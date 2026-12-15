import { Router } from 'express';
import { aceitar } from '../controllers/convite.controller';
import { autenticar } from '../middlewares/autenticar';
import { validar } from '../middlewares/validar';
import { esquemaAceiteConvite } from '../schemas/convite.schema';

export const rotasConvites = Router();

rotasConvites.post('/aceitar', autenticar, validar(esquemaAceiteConvite), aceitar);
