import { Router } from 'express';
import { baixar, enviar } from '../controllers/sync.controller';
import { autenticar } from '../middlewares/autenticar';
import { validar } from '../middlewares/validar';
import { esquemaSync } from '../schemas/sync.schema';

export const rotasSync = Router();

rotasSync.use(autenticar);

rotasSync.get('/', baixar);
rotasSync.post('/', validar(esquemaSync), enviar);
