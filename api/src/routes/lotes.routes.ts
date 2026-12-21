import { Router } from 'express';
import { detalhar, gerarEtiqueta, listar, verificar } from '../controllers/lote.controller';
import { autenticar } from '../middlewares/autenticar';

export const rotasLotes = Router();

rotasLotes.use(autenticar);

rotasLotes.get('/', listar);
rotasLotes.get('/:id', detalhar);
rotasLotes.get('/:id/verificar', verificar);
rotasLotes.get('/:id/etiqueta', gerarEtiqueta);
