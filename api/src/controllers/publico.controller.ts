import { RequestHandler } from 'express';
import { ErroApp } from '../middlewares/erros';
import { esquemaTokenPublico } from '../schemas/publico.schema';
import * as publicoService from '../services/publico.service';

export const buscarLote: RequestHandler = async (req, res) => {
  const lido = esquemaTokenPublico.safeParse(req.params);
  if (!lido.success) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }
  const lote = await publicoService.buscarLote(lido.data.token);
  res.json(lote);
};
