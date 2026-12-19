import { RequestHandler } from 'express';
import * as syncService from '../services/sync.service';

export const baixar: RequestHandler = async (req, res) => {
  const dados = await syncService.baixar(req.usuarioId);
  res.json(dados);
};

export const enviar: RequestHandler = async (req, res) => {
  const resultado = await syncService.enviar(req.body, req.usuarioId);
  res.json(resultado);
};
