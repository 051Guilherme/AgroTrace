import { randomBytes } from 'node:crypto';
import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ZodType } from 'zod';
import { emTransacao, pool } from '../config/db';
import { ErroApp } from '../middlewares/erros';
import { Papel } from '../schemas/propriedade.schema';
import {
  DadosSync,
  esquemaEventoSync,
  esquemaLoteSync,
  esquemaTalhaoSync,
  EventoSync,
  LoteSync,
  TalhaoSync,
} from '../schemas/sync.schema';
import { montarCanonico } from '../utils/canonico';
import { avisarDonos } from './email.service';
import { calcularHash, HASH_INICIAL } from './hash.service';
import { LinhaEvento, montarHistorico } from './lote.service';
import * as propriedadeService from './propriedade.service';

type Resultado = { client_uuid: string | null; status: 'aceito' | 'ignorado' | 'recusado'; motivo?: string } & Record<string, unknown>;

interface LinhaDono extends RowDataPacket {
  id: number;
  propriedade_id: number;
}

interface LinhaLoteDono extends LinhaDono {
  token_publico: string;
}

interface LinhaEventoGravado extends RowDataPacket {
  id: number;
  lote_id: number;
  sequencia: number;
  hash_atual: string;
  propriedade_id: number;
}

interface LinhaUltimo extends RowDataPacket {
  sequencia: number;
  hash_atual: string;
}

interface LinhaMembroSync extends RowDataPacket {
  propriedade_id: number;
  usuario_id: number;
  nome: string;
  papel: Papel;
}

interface LinhaTalhaoSync extends RowDataPacket {
  id: number;
  client_uuid: string;
  propriedade_id: number;
  nome: string;
  latitude: string;
  longitude: string;
  criado_em: Date;
}

interface LinhaLoteSync extends RowDataPacket {
  id: number;
  client_uuid: string;
  talhao_id: number;
  talhao_uuid: string;
  propriedade_id: number;
  cultura: string;
  variedade: string | null;
  token_publico: string;
  criado_por: number;
  criado_em: Date;
}

interface LinhaEventoSync extends LinhaEvento {
  lote_id: number;
}

const NAO_MEMBRO = 'Você não é mais membro desta propriedade.';

async function conferirMembro(conexao: PoolConnection, propriedadeId: number, usuarioId: number) {
  const [linhas] = await conexao.execute<RowDataPacket[]>(
    'SELECT papel FROM membros_propriedade WHERE propriedade_id = ? AND usuario_id = ? FOR SHARE',
    [propriedadeId, usuarioId],
  );
  if (linhas.length === 0) {
    throw new ErroApp(403, NAO_MEMBRO);
  }
}

async function gravarTalhao(conexao: PoolConnection, talhao: TalhaoSync, usuarioId: number): Promise<Resultado> {
  const [existentes] = await conexao.execute<LinhaDono[]>(
    'SELECT id, propriedade_id FROM talhoes WHERE client_uuid = ?',
    [talhao.client_uuid],
  );
  if (existentes[0]) {
    await conferirMembro(conexao, existentes[0].propriedade_id, usuarioId);
    return { client_uuid: talhao.client_uuid, status: 'ignorado', id: existentes[0].id };
  }

  await conferirMembro(conexao, talhao.propriedade_id, usuarioId);
  const [resultado] = await conexao.execute<ResultSetHeader>(
    'INSERT INTO talhoes (client_uuid, propriedade_id, nome, latitude, longitude, criado_por) VALUES (?, ?, ?, ?, ?, ?)',
    [talhao.client_uuid, talhao.propriedade_id, talhao.nome, talhao.latitude, talhao.longitude, usuarioId],
  );
  return { client_uuid: talhao.client_uuid, status: 'aceito', id: resultado.insertId };
}

async function gravarLote(conexao: PoolConnection, lote: LoteSync, usuarioId: number): Promise<Resultado> {
  const [existentes] = await conexao.execute<LinhaLoteDono[]>(
    `SELECT l.id, l.token_publico, t.propriedade_id
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
      WHERE l.client_uuid = ?`,
    [lote.client_uuid],
  );
  if (existentes[0]) {
    await conferirMembro(conexao, existentes[0].propriedade_id, usuarioId);
    return { client_uuid: lote.client_uuid, status: 'ignorado', id: existentes[0].id, token_publico: existentes[0].token_publico };
  }

  const [talhoes] = await conexao.execute<LinhaDono[]>(
    'SELECT id, propriedade_id FROM talhoes WHERE client_uuid = ?',
    [lote.talhao_uuid],
  );
  if (!talhoes[0]) {
    throw new ErroApp(404, 'Talhão não encontrado.');
  }
  await conferirMembro(conexao, talhoes[0].propriedade_id, usuarioId);

  const tokenPublico = randomBytes(16).toString('hex');
  const [resultado] = await conexao.execute<ResultSetHeader>(
    'INSERT INTO lotes (client_uuid, talhao_id, cultura, variedade, token_publico, criado_por) VALUES (?, ?, ?, ?, ?, ?)',
    [lote.client_uuid, talhoes[0].id, lote.cultura, lote.variedade ?? null, tokenPublico, usuarioId],
  );
  return { client_uuid: lote.client_uuid, status: 'aceito', id: resultado.insertId, token_publico: tokenPublico };
}

async function gravarEvento(conexao: PoolConnection, evento: EventoSync, usuarioId: number): Promise<Resultado> {
  const [existentes] = await conexao.execute<LinhaEventoGravado[]>(
    `SELECT e.id, e.lote_id, e.sequencia, e.hash_atual, t.propriedade_id
       FROM eventos_lote e
       JOIN lotes l ON l.id = e.lote_id
       JOIN talhoes t ON t.id = l.talhao_id
      WHERE e.client_uuid = ?`,
    [evento.client_uuid],
  );
  if (existentes[0]) {
    await conferirMembro(conexao, existentes[0].propriedade_id, usuarioId);
    return {
      client_uuid: evento.client_uuid,
      status: 'ignorado',
      id: existentes[0].id,
      sequencia: existentes[0].sequencia,
      hash_atual: existentes[0].hash_atual,
    };
  }

  const [lotes] = await conexao.execute<LinhaDono[]>(
    `SELECT l.id, t.propriedade_id
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
      WHERE l.client_uuid = ?
        FOR UPDATE`,
    [evento.lote_uuid],
  );
  const lote = lotes[0];
  if (!lote) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }
  await conferirMembro(conexao, lote.propriedade_id, usuarioId);

  if (evento.autor_id !== usuarioId) {
    throw new ErroApp(403, 'O autor do manejo precisa ser a pessoa conectada.');
  }

  let corrigeEventoId: number | null = null;
  if (evento.corrige_evento_uuid) {
    const [corrigidos] = await conexao.execute<RowDataPacket[]>(
      'SELECT id FROM eventos_lote WHERE client_uuid = ? AND lote_id = ?',
      [evento.corrige_evento_uuid, lote.id],
    );
    if (!corrigidos[0]) {
      throw new ErroApp(422, 'O manejo corrigido não existe neste lote.');
    }
    corrigeEventoId = corrigidos[0].id;
  }

  const [ultimos] = await conexao.execute<LinhaUltimo[]>(
    'SELECT sequencia, hash_atual FROM eventos_lote WHERE lote_id = ? ORDER BY sequencia DESC LIMIT 1 FOR UPDATE',
    [lote.id],
  );
  const sequencia = (ultimos[0]?.sequencia ?? 0) + 1;
  const hashAnterior = ultimos[0]?.hash_atual ?? HASH_INICIAL;
  const dadosCanonicos = montarCanonico({ ...evento, autor_id: usuarioId });
  const hashAtual = calcularHash(hashAnterior, dadosCanonicos);

  const [resultado] = await conexao.execute<ResultSetHeader>(
    `INSERT INTO eventos_lote
       (lote_id, sequencia, client_uuid, autor_id, tipo, corrige_evento_id, data_evento, dados_canonicos, hash_anterior, hash_atual)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lote.id,
      sequencia,
      evento.client_uuid,
      usuarioId,
      evento.tipo,
      corrigeEventoId,
      new Date(evento.data_evento),
      dadosCanonicos,
      hashAnterior,
      hashAtual,
    ],
  );
  return {
    client_uuid: evento.client_uuid,
    status: 'aceito',
    id: resultado.insertId,
    lote_id: lote.id,
    sequencia,
    hash_atual: hashAtual,
  };
}

function lerUuid(item: unknown) {
  const valor = (item as { client_uuid?: unknown } | null)?.client_uuid;
  return typeof valor === 'string' ? valor : null;
}

async function processar<T>(
  itens: unknown[],
  esquema: ZodType<T>,
  gravar: (conexao: PoolConnection, item: T, usuarioId: number) => Promise<Resultado>,
  usuarioId: number,
) {
  const resultados: Resultado[] = [];

  for (const item of itens) {
    const lido = esquema.safeParse(item);
    if (!lido.success) {
      const problema = lido.error.issues[0];
      resultados.push({ client_uuid: lerUuid(item), status: 'recusado', motivo: problema.message });
      continue;
    }

    for (let tentativa = 1; ; tentativa++) {
      try {
        resultados.push(await emTransacao((conexao) => gravar(conexao, lido.data, usuarioId)));
        break;
      } catch (erro) {
        if (erro instanceof ErroApp) {
          resultados.push({ client_uuid: lerUuid(item), status: 'recusado', motivo: erro.message });
          break;
        }
        const codigo = (erro as { code?: string }).code;
        if (tentativa < 3 && (codigo === 'ER_DUP_ENTRY' || codigo === 'ER_LOCK_DEADLOCK')) {
          continue;
        }
        throw erro;
      }
    }
  }

  return resultados;
}

export async function gravar(dados: DadosSync, usuarioId: number) {
  const talhoes = await processar(dados.talhoes, esquemaTalhaoSync, gravarTalhao, usuarioId);
  const lotes = await processar(dados.lotes, esquemaLoteSync, gravarLote, usuarioId);
  const eventos = await processar(dados.eventos, esquemaEventoSync, gravarEvento, usuarioId);
  return { talhoes, lotes, eventos };
}

export async function enviar(dados: DadosSync, usuarioId: number) {
  const resultado = await gravar(dados, usuarioId);

  const alterados = new Set(resultado.eventos.filter((evento) => evento.status === 'aceito').map((evento) => Number(evento.lote_id)));
  avisarDonos([...alterados]).catch((erro) => console.error('Não foi possível avisar os donos por e-mail:', erro));

  return resultado;
}

export async function baixar(usuarioId: number) {
  const propriedades = await propriedadeService.listar(usuarioId);
  const ids = propriedades.map((propriedade) => propriedade.id);
  if (ids.length === 0) {
    return { propriedades: [] };
  }

  const [membros] = await pool.query<LinhaMembroSync[]>(
    `SELECT m.propriedade_id, m.usuario_id, u.nome, m.papel
       FROM membros_propriedade m
       JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.propriedade_id IN (?)
      ORDER BY m.papel, u.nome`,
    [ids],
  );

  const [talhoes] = await pool.query<LinhaTalhaoSync[]>(
    `SELECT id, client_uuid, propriedade_id, nome, latitude, longitude, criado_em
       FROM talhoes
      WHERE propriedade_id IN (?)
      ORDER BY nome`,
    [ids],
  );

  const [lotes] = await pool.query<LinhaLoteSync[]>(
    `SELECT l.id, l.client_uuid, l.talhao_id, t.client_uuid AS talhao_uuid, t.propriedade_id,
            l.cultura, l.variedade, l.token_publico, l.criado_por, l.criado_em
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
      WHERE t.propriedade_id IN (?)
      ORDER BY l.criado_em DESC, l.id DESC`,
    [ids],
  );

  const [eventos] = await pool.query<LinhaEventoSync[]>(
    `SELECT e.id, e.lote_id, e.sequencia, e.sincronizado_em, e.dados_canonicos, e.hash_atual
       FROM eventos_lote e
       JOIN lotes l ON l.id = e.lote_id
       JOIN talhoes t ON t.id = l.talhao_id
      WHERE t.propriedade_id IN (?)
      ORDER BY e.data_evento, e.sequencia`,
    [ids],
  );

  const historico = await montarHistorico(eventos);

  return {
    propriedades: propriedades.map((propriedade) => ({
      ...propriedade,
      membros: membros
        .filter((membro) => membro.propriedade_id === propriedade.id)
        .map((membro) => ({ usuario_id: membro.usuario_id, nome: membro.nome, papel: membro.papel })),
      talhoes: talhoes
        .filter((talhao) => talhao.propriedade_id === propriedade.id)
        .map((talhao) => ({
          id: talhao.id,
          client_uuid: talhao.client_uuid,
          nome: talhao.nome,
          latitude: Number(talhao.latitude),
          longitude: Number(talhao.longitude),
          criado_em: talhao.criado_em,
        })),
      lotes: lotes
        .filter((lote) => lote.propriedade_id === propriedade.id)
        .map((lote) => ({
          id: lote.id,
          client_uuid: lote.client_uuid,
          talhao_id: lote.talhao_id,
          talhao_uuid: lote.talhao_uuid,
          cultura: lote.cultura,
          variedade: lote.variedade,
          token_publico: lote.token_publico,
          criado_por: lote.criado_por,
          criado_em: lote.criado_em,
          historico: historico.filter((_, indice) => eventos[indice].lote_id === lote.id),
        })),
    })),
  };
}
