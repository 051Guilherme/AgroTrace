import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { emTransacao, pool } from '../config/db';
import { DadosEdicaoPropriedade, DadosNovaPropriedade, Papel } from '../schemas/propriedade.schema';
import { exigirDono, exigirMembro } from './membro.service';

interface LinhaTalhao extends RowDataPacket {
  id: number;
  client_uuid: string;
  nome: string;
  latitude: string;
  longitude: string;
  criado_em: Date;
  total_lotes: number;
}

interface LinhaPropriedade extends RowDataPacket {
  id: number;
  nome: string;
  municipio: string;
  exibir_localizacao: number;
  papel: Papel;
}

function montar(linha: LinhaPropriedade) {
  return {
    id: linha.id,
    nome: linha.nome,
    municipio: linha.municipio,
    exibir_localizacao: Boolean(linha.exibir_localizacao),
    papel: linha.papel,
  };
}

async function buscar(propriedadeId: number, usuarioId: number) {
  const [linhas] = await pool.execute<LinhaPropriedade[]>(
    `SELECT p.id, p.nome, p.municipio, p.exibir_localizacao, m.papel
       FROM propriedades p
       JOIN membros_propriedade m ON m.propriedade_id = p.id
      WHERE p.id = ? AND m.usuario_id = ?`,
    [propriedadeId, usuarioId],
  );
  return montar(linhas[0]);
}

export async function listar(usuarioId: number) {
  const [linhas] = await pool.execute<LinhaPropriedade[]>(
    `SELECT p.id, p.nome, p.municipio, p.exibir_localizacao, m.papel
       FROM propriedades p
       JOIN membros_propriedade m ON m.propriedade_id = p.id
      WHERE m.usuario_id = ?
      ORDER BY p.nome`,
    [usuarioId],
  );
  return linhas.map(montar);
}

export async function criar(dados: DadosNovaPropriedade, usuarioId: number) {
  const propriedadeId = await emTransacao(async (conexao) => {
    const [resultado] = await conexao.execute<ResultSetHeader>(
      'INSERT INTO propriedades (nome, municipio, exibir_localizacao, criado_por) VALUES (?, ?, ?, ?)',
      [dados.nome, dados.municipio, dados.exibir_localizacao, usuarioId],
    );

    await conexao.execute(
      "INSERT INTO membros_propriedade (propriedade_id, usuario_id, papel) VALUES (?, ?, 'dono')",
      [resultado.insertId, usuarioId],
    );

    return resultado.insertId;
  });

  return buscar(propriedadeId, usuarioId);
}

export async function editar(propriedadeId: number, dados: DadosEdicaoPropriedade, usuarioId: number) {
  await exigirDono(propriedadeId, usuarioId);

  const atual = await buscar(propriedadeId, usuarioId);
  const novo = { ...atual, ...dados };

  await pool.execute(
    'UPDATE propriedades SET nome = ?, municipio = ?, exibir_localizacao = ? WHERE id = ?',
    [novo.nome, novo.municipio, novo.exibir_localizacao, propriedadeId],
  );

  return buscar(propriedadeId, usuarioId);
}

export async function listarTalhoes(propriedadeId: number, usuarioId: number) {
  await exigirMembro(propriedadeId, usuarioId);

  const [linhas] = await pool.execute<LinhaTalhao[]>(
    `SELECT t.id, t.client_uuid, t.nome, t.latitude, t.longitude, t.criado_em, COUNT(l.id) AS total_lotes
       FROM talhoes t
       LEFT JOIN lotes l ON l.talhao_id = t.id
      WHERE t.propriedade_id = ?
      GROUP BY t.id
      ORDER BY t.nome`,
    [propriedadeId],
  );
  return linhas.map((linha) => ({
    id: linha.id,
    client_uuid: linha.client_uuid,
    nome: linha.nome,
    latitude: Number(linha.latitude),
    longitude: Number(linha.longitude),
    criado_em: linha.criado_em,
    total_lotes: Number(linha.total_lotes),
  }));
}
