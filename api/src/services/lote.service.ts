import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { ErroApp } from '../middlewares/erros';
import { Papel } from '../schemas/propriedade.schema';
import { lerCanonico } from '../utils/canonico';
import { calcularHash, HASH_INICIAL } from './hash.service';
import { gerarQrCode, montarLinkPublico } from './qrcode.service';
import { exigirMembro } from './membro.service';

interface LinhaLoteResumo extends RowDataPacket {
  id: number;
  client_uuid: string;
  cultura: string;
  variedade: string | null;
  criado_em: Date;
  talhao_id: number;
  talhao_nome: string;
  propriedade_id: number;
  propriedade_nome: string;
  total_eventos: number;
}

interface LinhaLote extends RowDataPacket {
  id: number;
  client_uuid: string;
  cultura: string;
  variedade: string | null;
  token_publico: string;
  criado_em: Date;
  criado_por: number;
  criado_por_nome: string;
  talhao_id: number;
  talhao_nome: string;
  latitude: string;
  longitude: string;
  propriedade_id: number;
  propriedade_nome: string;
  municipio: string;
  papel: Papel;
}

export interface LinhaEvento extends RowDataPacket {
  id: number;
  sequencia: number;
  sincronizado_em: Date;
  dados_canonicos: string;
  hash_atual: string;
}

interface LinhaUsuario extends RowDataPacket {
  id: number;
  nome: string;
}

export async function listar(usuarioId: number, propriedadeId?: number) {
  if (propriedadeId) {
    await exigirMembro(propriedadeId, usuarioId);
  }

  const parametros: number[] = [usuarioId];
  let filtro = '';
  if (propriedadeId) {
    filtro = 'WHERE p.id = ?';
    parametros.push(propriedadeId);
  }

  const [linhas] = await pool.execute<LinhaLoteResumo[]>(
    `SELECT l.id, l.client_uuid, l.cultura, l.variedade, l.criado_em,
            t.id AS talhao_id, t.nome AS talhao_nome,
            p.id AS propriedade_id, p.nome AS propriedade_nome,
            COUNT(e.id) AS total_eventos
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN propriedades p ON p.id = t.propriedade_id
       JOIN membros_propriedade m ON m.propriedade_id = p.id AND m.usuario_id = ?
       LEFT JOIN eventos_lote e ON e.lote_id = l.id
      ${filtro}
      GROUP BY l.id
      ORDER BY l.criado_em DESC, l.id DESC`,
    parametros,
  );

  return linhas.map((linha) => ({
    id: linha.id,
    client_uuid: linha.client_uuid,
    cultura: linha.cultura,
    variedade: linha.variedade,
    criado_em: linha.criado_em,
    talhao: { id: linha.talhao_id, nome: linha.talhao_nome },
    propriedade: { id: linha.propriedade_id, nome: linha.propriedade_nome },
    total_eventos: Number(linha.total_eventos),
  }));
}

async function buscarNomes(ids: number[]) {
  const nomes = new Map<number, string>();
  if (ids.length === 0) {
    return nomes;
  }

  const [linhas] = await pool.query<LinhaUsuario[]>('SELECT id, nome FROM usuarios WHERE id IN (?)', [ids]);
  for (const linha of linhas) {
    nomes.set(linha.id, linha.nome);
  }
  return nomes;
}

export async function montarHistorico(eventos: LinhaEvento[]) {
  const lidos = eventos.map((evento) => ({ linha: evento, conteudo: lerCanonico(evento.dados_canonicos) }));
  const nomes = await buscarNomes([...new Set(lidos.map((evento) => evento.conteudo.autor_id))]);

  return lidos.map(({ linha, conteudo }) => ({
    id: linha.id,
    client_uuid: conteudo.client_uuid,
    sequencia: linha.sequencia,
    tipo: conteudo.tipo,
    data_evento: conteudo.data_evento,
    sincronizado_em: linha.sincronizado_em,
    autor: { id: conteudo.autor_id, nome: nomes.get(conteudo.autor_id) ?? null },
    descricao: conteudo.descricao,
    quantidade: conteudo.quantidade,
    unidade: conteudo.unidade,
    latitude: conteudo.latitude,
    longitude: conteudo.longitude,
    motivo: conteudo.motivo,
    corrige_evento_uuid: conteudo.corrige_evento_uuid,
    corrigido_por: lidos
      .filter((outro) => outro.conteudo.corrige_evento_uuid === conteudo.client_uuid)
      .map((outro) => outro.conteudo.client_uuid),
    hash_atual: linha.hash_atual,
  }));
}

export async function detalhar(loteId: number, usuarioId: number) {
  const [linhas] = await pool.execute<LinhaLote[]>(
    `SELECT l.id, l.client_uuid, l.cultura, l.variedade, l.token_publico, l.criado_em,
            l.criado_por, u.nome AS criado_por_nome,
            t.id AS talhao_id, t.nome AS talhao_nome, t.latitude, t.longitude,
            p.id AS propriedade_id, p.nome AS propriedade_nome, p.municipio, m.papel
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN propriedades p ON p.id = t.propriedade_id
       JOIN membros_propriedade m ON m.propriedade_id = p.id AND m.usuario_id = ?
       JOIN usuarios u ON u.id = l.criado_por
      WHERE l.id = ?`,
    [usuarioId, loteId],
  );

  const lote = linhas[0];
  if (!lote) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }

  const [eventos] = await pool.execute<LinhaEvento[]>(
    `SELECT id, sequencia, sincronizado_em, dados_canonicos, hash_atual
       FROM eventos_lote
      WHERE lote_id = ?
      ORDER BY data_evento, sequencia`,
    [loteId],
  );

  const historico = await montarHistorico(eventos);

  return {
    id: lote.id,
    client_uuid: lote.client_uuid,
    cultura: lote.cultura,
    variedade: lote.variedade,
    token_publico: lote.token_publico,
    criado_em: lote.criado_em,
    criado_por: { id: lote.criado_por, nome: lote.criado_por_nome },
    talhao: {
      id: lote.talhao_id,
      nome: lote.talhao_nome,
      latitude: Number(lote.latitude),
      longitude: Number(lote.longitude),
    },
    propriedade: {
      id: lote.propriedade_id,
      nome: lote.propriedade_nome,
      municipio: lote.municipio,
      papel: lote.papel,
    },
    historico,
  };
}

interface LinhaElo extends RowDataPacket {
  sequencia: number;
  dados_canonicos: string;
  hash_anterior: string;
  hash_atual: string;
}

export async function verificar(loteId: number, usuarioId: number) {
  const [lotes] = await pool.execute<RowDataPacket[]>(
    `SELECT l.id
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN membros_propriedade m ON m.propriedade_id = t.propriedade_id AND m.usuario_id = ?
      WHERE l.id = ?`,
    [usuarioId, loteId],
  );
  if (!lotes[0]) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }

  const cadeia = await conferirCadeia(loteId);
  const [resultado] = await pool.execute<ResultSetHeader>(
    'INSERT INTO verificacoes_integridade (lote_id, integra, sequencia_falha) VALUES (?, ?, ?)',
    [loteId, cadeia.integra, cadeia.sequencia_falha],
  );

  return { verificacao_id: resultado.insertId, lote_id: loteId, ...cadeia, verificado_em: new Date() };
}

export async function conferirCadeia(loteId: number) {
  const [elos] = await pool.execute<LinhaElo[]>(
    'SELECT sequencia, dados_canonicos, hash_anterior, hash_atual FROM eventos_lote WHERE lote_id = ? ORDER BY sequencia',
    [loteId],
  );

  let hashEsperado = HASH_INICIAL;
  let sequenciaFalha: number | null = null;
  for (const [indice, elo] of elos.entries()) {
    const confere =
      elo.sequencia === indice + 1 &&
      elo.hash_anterior === hashEsperado &&
      elo.hash_atual === calcularHash(hashEsperado, elo.dados_canonicos);
    if (!confere) {
      sequenciaFalha = elo.sequencia;
      break;
    }
    hashEsperado = elo.hash_atual;
  }

  const ultimo = elos.at(-1);
  return {
    integra: sequenciaFalha === null,
    sequencia_falha: sequenciaFalha,
    total_eventos: elos.length,
    ultima_sequencia: ultimo?.sequencia ?? null,
    ultimo_hash: ultimo?.hash_atual ?? null,
  };
}

interface LinhaEtiqueta extends RowDataPacket {
  cultura: string;
  variedade: string | null;
  token_publico: string;
  propriedade_nome: string;
  municipio: string;
}

export async function gerarEtiqueta(loteId: number, usuarioId: number) {
  const [lotes] = await pool.execute<LinhaEtiqueta[]>(
    `SELECT l.cultura, l.variedade, l.token_publico, p.nome AS propriedade_nome, p.municipio
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN propriedades p ON p.id = t.propriedade_id
       JOIN membros_propriedade m ON m.propriedade_id = p.id AND m.usuario_id = ?
      WHERE l.id = ?`,
    [usuarioId, loteId],
  );
  const lote = lotes[0];
  if (!lote) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }

  const link = montarLinkPublico(lote.token_publico);
  const qrcode = await gerarQrCode(link);
  const [resultado] = await pool.execute<ResultSetHeader>('INSERT INTO etiquetas (lote_id) VALUES (?)', [loteId]);

  return {
    etiqueta_id: resultado.insertId,
    lote_id: loteId,
    cultura: lote.cultura,
    variedade: lote.variedade,
    propriedade: { nome: lote.propriedade_nome, municipio: lote.municipio },
    link,
    qrcode,
    gerada_em: new Date(),
  };
}
