import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { emTransacao, pool } from '../config/db';
import { ErroApp } from '../middlewares/erros';
import { Papel } from '../schemas/propriedade.schema';

interface LinhaPapel extends RowDataPacket {
  papel: Papel;
}

interface LinhaMembro extends RowDataPacket {
  usuario_id: number;
  nome: string;
  papel: Papel;
  entrou_em: Date;
}

export async function buscarPapel(propriedadeId: number, usuarioId: number) {
  const [linhas] = await pool.execute<LinhaPapel[]>(
    'SELECT papel FROM membros_propriedade WHERE propriedade_id = ? AND usuario_id = ?',
    [propriedadeId, usuarioId],
  );
  return linhas[0]?.papel ?? null;
}

export async function exigirMembro(propriedadeId: number, usuarioId: number) {
  const papel = await buscarPapel(propriedadeId, usuarioId);
  if (!papel) {
    throw new ErroApp(404, 'Propriedade não encontrada.');
  }
  return papel;
}

export async function exigirDono(propriedadeId: number, usuarioId: number) {
  const papel = await exigirMembro(propriedadeId, usuarioId);
  if (papel !== 'dono') {
    throw new ErroApp(403, 'Apenas os donos da propriedade podem fazer isso.');
  }
}

export async function listar(propriedadeId: number, usuarioId: number) {
  await exigirMembro(propriedadeId, usuarioId);

  const [linhas] = await pool.execute<LinhaMembro[]>(
    `SELECT m.usuario_id, u.nome, m.papel, m.entrou_em
       FROM membros_propriedade m
       JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.propriedade_id = ?
      ORDER BY m.papel, u.nome`,
    [propriedadeId],
  );
  return linhas.map((linha) => ({
    usuario_id: linha.usuario_id,
    nome: linha.nome,
    papel: linha.papel,
    entrou_em: linha.entrou_em,
  }));
}

async function travarMembros(conexao: PoolConnection, propriedadeId: number, usuarioId: number, alvoId: number) {
  const [linhas] = await conexao.execute<LinhaMembro[]>(
    'SELECT usuario_id, papel FROM membros_propriedade WHERE propriedade_id = ? FOR UPDATE',
    [propriedadeId],
  );

  const quemPede = linhas.find((linha) => linha.usuario_id === usuarioId);
  if (!quemPede) {
    throw new ErroApp(404, 'Propriedade não encontrada.');
  }
  if (quemPede.papel !== 'dono') {
    throw new ErroApp(403, 'Apenas os donos da propriedade podem fazer isso.');
  }

  const alvo = linhas.find((linha) => linha.usuario_id === alvoId);
  if (!alvo) {
    throw new ErroApp(404, 'Membro não encontrado nesta propriedade.');
  }

  const totalDonos = linhas.filter((linha) => linha.papel === 'dono').length;
  return { alvo, ehUltimoDono: alvo.papel === 'dono' && totalDonos === 1 };
}

export async function mudarPapel(propriedadeId: number, usuarioId: number, alvoId: number, papel: Papel) {
  return emTransacao(async (conexao) => {
    const { alvo, ehUltimoDono } = await travarMembros(conexao, propriedadeId, usuarioId, alvoId);

    if (ehUltimoDono && papel === 'membro') {
      throw new ErroApp(409, 'A propriedade precisa ter pelo menos um dono.');
    }

    if (alvo.papel !== papel) {
      await conexao.execute(
        'UPDATE membros_propriedade SET papel = ? WHERE propriedade_id = ? AND usuario_id = ?',
        [papel, propriedadeId, alvoId],
      );
    }

    return { usuario_id: alvoId, papel };
  });
}

export async function remover(propriedadeId: number, usuarioId: number, alvoId: number) {
  await emTransacao(async (conexao) => {
    const { ehUltimoDono } = await travarMembros(conexao, propriedadeId, usuarioId, alvoId);

    if (ehUltimoDono) {
      throw new ErroApp(409, 'A propriedade precisa ter pelo menos um dono.');
    }

    await conexao.execute(
      'DELETE FROM membros_propriedade WHERE propriedade_id = ? AND usuario_id = ?',
      [propriedadeId, alvoId],
    );
  });
}
