import { Router } from 'express';
import { detalhar, listar } from '../controllers/lote.controller';
import { autenticar } from '../middlewares/autenticar';

export const rotasLotes = Router();

rotasLotes.use(autenticar);

rotasLotes.get('/', listar);
rotasLotes.get('/:id', detalhar);
