import { Router } from 'express';
import { cadastro, login } from '../controllers/auth.controller';
import { validar } from '../middlewares/validar';
import { esquemaCadastro, esquemaLogin } from '../schemas/auth.schema';

export const rotasAuth = Router();

rotasAuth.post('/cadastro', validar(esquemaCadastro), cadastro);
rotasAuth.post('/login', validar(esquemaLogin), login);
