import { RequestHandler } from 'express';
import jwt, { TokenExpiredError } from 'jsonwebtoken';
import { env } from '../config/env';
import { ErroApp } from './erros';

export const autenticar: RequestHandler = (req, res, next) => {
  const cabecalho = req.headers.authorization;

  if (!cabecalho || !cabecalho.startsWith('Bearer ')) {
    throw new ErroApp(401, 'Faça login para continuar.');
  }

  const token = cabecalho.slice('Bearer '.length);

  try {
    const dados = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    const usuarioId = typeof dados === 'object' ? Number(dados.sub) : NaN;

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      throw new Error('Token sem usuário.');
    }

    req.usuarioId = usuarioId;
  } catch (erro) {
    if (erro instanceof TokenExpiredError) {
      throw new ErroApp(401, 'Sua sessão expirou. Entre novamente.');
    }
    throw new ErroApp(401, 'Sessão inválida. Entre novamente.');
  }

  next();
};
