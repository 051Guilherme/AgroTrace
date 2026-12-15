import { RequestHandler } from 'express';
import { esquemaParamsPropriedade } from '../schemas/propriedade.schema';
import * as conviteService from '../services/convite.service';

export const gerar: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsPropriedade.parse(req.params);
  const convite = await conviteService.gerar(id, req.usuarioId);
  res.status(201).json(convite);
};

export const aceitar: RequestHandler = async (req, res) => {
  const propriedade = await conviteService.aceitar(req.body.codigo, req.usuarioId);
  res.json(propriedade);
};
