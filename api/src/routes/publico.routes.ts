import { Router } from 'express';
import { buscarLote } from '../controllers/publico.controller';

export const rotasPublico = Router();

rotasPublico.get('/lotes/:token', buscarLote);
