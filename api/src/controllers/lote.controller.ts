import { RequestHandler } from 'express';
import { esquemaFiltroLotes, esquemaParamsLote } from '../schemas/lote.schema';
import * as loteService from '../services/lote.service';

export const listar: RequestHandler = async (req, res) => {
  const { propriedade_id } = esquemaFiltroLotes.parse(req.query);
  const lotes = await loteService.listar(req.usuarioId, propriedade_id);
  res.json(lotes);
};

export const detalhar: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsLote.parse(req.params);
  const lote = await loteService.detalhar(id, req.usuarioId);
  res.json(lote);
};

export const verificar: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsLote.parse(req.params);
  const resultado = await loteService.verificar(id, req.usuarioId);
  res.json(resultado);
};

export const gerarEtiqueta: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsLote.parse(req.params);
  const etiqueta = await loteService.gerarEtiqueta(id, req.usuarioId);
  res.json(etiqueta);
};
