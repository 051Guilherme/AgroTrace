import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { env } from '../config/env';
import { ErroApp } from '../middlewares/erros';
import { DadosCadastro, DadosLogin } from '../schemas/auth.schema';

const CUSTO_BCRYPT = 10;

interface LinhaUsuario extends RowDataPacket {
  id: number;
  nome: string;
  email: string;
  senha_hash: string;
}

function gerarToken(usuarioId: number) {
  return jwt.sign({ sub: String(usuarioId) }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export async function cadastrar(dados: DadosCadastro) {
  const senhaHash = await bcrypt.hash(dados.senha, CUSTO_BCRYPT);

  try {
    const [resultado] = await pool.execute<ResultSetHeader>(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      [dados.nome, dados.email, senhaHash],
    );

    const usuario = { id: resultado.insertId, nome: dados.nome, email: dados.email };
    return { usuario, token: gerarToken(usuario.id) };
  } catch (erro) {
    if ((erro as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw new ErroApp(409, 'Este e-mail já está cadastrado.');
    }
    throw erro;
  }
}

export async function entrar(dados: DadosLogin) {
  const [linhas] = await pool.execute<LinhaUsuario[]>(
    'SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?',
    [dados.email],
  );

  const encontrado = linhas[0];
  const senhaConfere = encontrado ? await bcrypt.compare(dados.senha, encontrado.senha_hash) : false;

  if (!encontrado || !senhaConfere) {
    throw new ErroApp(401, 'E-mail ou senha incorretos.');
  }

  const usuario = { id: encontrado.id, nome: encontrado.nome, email: encontrado.email };
  return { usuario, token: gerarToken(usuario.id) };
}
