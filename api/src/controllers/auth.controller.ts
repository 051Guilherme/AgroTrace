import { RequestHandler } from 'express';
import * as authService from '../services/auth.service';

export const cadastro: RequestHandler = async (req, res) => {
  const resultado = await authService.cadastrar(req.body);
  res.status(201).json(resultado);
};

export const login: RequestHandler = async (req, res) => {
  const resultado = await authService.entrar(req.body);
  res.json(resultado);
};
