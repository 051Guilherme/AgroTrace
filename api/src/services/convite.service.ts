import { RowDataPacket } from 'mysql2/promise';
import { emTransacao, pool } from '../config/db';
import { ErroApp } from '../middlewares/erros';
import { formatarCodigo, gerarCodigo } from '../utils/codigo';
import { exigirDono } from './membro.service';

const DIAS_DE_VALIDADE = 7;
const TENTATIVAS = 5;

interface LinhaConvite extends RowDataPacket {
  id: number;
  propriedade_id: number;
  usado_por: number | null;
  expira_em: Date;
  nome: string;
  municipio: string;
}

export async function gerar(propriedadeId: number, usuarioId: number) {
  await exigirDono(propriedadeId, usuarioId);

  const expiraEm = new Date(Date.now() + DIAS_DE_VALIDADE * 24 * 60 * 60 * 1000);
  expiraEm.setUTCMilliseconds(0);

  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    const codigo = gerarCodigo();
    try {
      await pool.execute(
        'INSERT INTO convites (propriedade_id, codigo, criado_por, expira_em) VALUES (?, ?, ?, ?)',
        [propriedadeId, codigo, usuarioId, expiraEm],
      );
      return { codigo: formatarCodigo(codigo), expira_em: expiraEm };
    } catch (erro) {
      if ((erro as { code?: string }).code !== 'ER_DUP_ENTRY') {
        throw erro;
      }
    }
  }

  throw new ErroApp(503, 'Não foi possível gerar o convite agora. Tente de novo.');
}

export async function aceitar(codigo: string, usuarioId: number) {
  return emTransacao(async (conexao) => {
    const [linhas] = await conexao.execute<LinhaConvite[]>(
      `SELECT c.id, c.propriedade_id, c.usado_por, c.expira_em, p.nome, p.municipio
         FROM convites c
         JOIN propriedades p ON p.id = c.propriedade_id
        WHERE c.codigo = ?
          FOR UPDATE`,
      [codigo],
    );

    const convite = linhas[0];
    if (!convite) {
      throw new ErroApp(404, 'Código de convite não encontrado. Confira as letras e os números.');
    }

    const [jaMembro] = await conexao.execute<RowDataPacket[]>(
      'SELECT 1 FROM membros_propriedade WHERE propriedade_id = ? AND usuario_id = ?',
      [convite.propriedade_id, usuarioId],
    );
    if (jaMembro.length > 0) {
      throw new ErroApp(409, 'Você já é membro desta propriedade.');
    }

    if (convite.usado_por !== null) {
      throw new ErroApp(410, 'Este convite já foi usado. Peça um novo código ao dono da propriedade.');
    }

    if (convite.expira_em.getTime() <= Date.now()) {
      throw new ErroApp(410, 'Este convite expirou. Peça um novo código ao dono da propriedade.');
    }

    await conexao.execute(
      "INSERT INTO membros_propriedade (propriedade_id, usuario_id, papel) VALUES (?, ?, 'membro')",
      [convite.propriedade_id, usuarioId],
    );

    await conexao.execute(
      'UPDATE convites SET usado_por = ?, usado_em = UTC_TIMESTAMP() WHERE id = ?',
      [usuarioId, convite.id],
    );

    return {
      id: convite.propriedade_id,
      nome: convite.nome,
      municipio: convite.municipio,
      papel: 'membro' as const,
    };
  });
}
