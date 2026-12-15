import { RequestHandler } from 'express';
import { esquemaParamsMembro, esquemaParamsPropriedade } from '../schemas/propriedade.schema';
import * as membroService from '../services/membro.service';
import * as propriedadeService from '../services/propriedade.service';

export const listar: RequestHandler = async (req, res) => {
  const propriedades = await propriedadeService.listar(req.usuarioId);
  res.json(propriedades);
};

export const criar: RequestHandler = async (req, res) => {
  const propriedade = await propriedadeService.criar(req.body, req.usuarioId);
  res.status(201).json(propriedade);
};

export const editar: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsPropriedade.parse(req.params);
  const propriedade = await propriedadeService.editar(id, req.body, req.usuarioId);
  res.json(propriedade);
};

export const listarMembros: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsPropriedade.parse(req.params);
  const membros = await membroService.listar(id, req.usuarioId);
  res.json(membros);
};

export const mudarPapel: RequestHandler = async (req, res) => {
  const { id, usuarioId } = esquemaParamsMembro.parse(req.params);
  const membro = await membroService.mudarPapel(id, req.usuarioId, usuarioId, req.body.papel);
  res.json(membro);
};

export const removerMembro: RequestHandler = async (req, res) => {
  const { id, usuarioId } = esquemaParamsMembro.parse(req.params);
  await membroService.remover(id, req.usuarioId, usuarioId);
  res.status(204).end();
};

export const listarTalhoes: RequestHandler = async (req, res) => {
  const { id } = esquemaParamsPropriedade.parse(req.params);
  const talhoes = await propriedadeService.listarTalhoes(id, req.usuarioId);
  res.json(talhoes);
};
