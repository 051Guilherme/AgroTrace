import { Router } from 'express';
import { gerar } from '../controllers/convite.controller';
import { criar, editar, listar, listarMembros, listarTalhoes, mudarPapel, removerMembro } from '../controllers/propriedade.controller';
import { autenticar } from '../middlewares/autenticar';
import { validar } from '../middlewares/validar';
import { esquemaEdicaoPropriedade, esquemaNovaPropriedade, esquemaPapel } from '../schemas/propriedade.schema';

export const rotasPropriedades = Router();

rotasPropriedades.use(autenticar);

rotasPropriedades.get('/', listar);
rotasPropriedades.post('/', validar(esquemaNovaPropriedade), criar);
rotasPropriedades.patch('/:id', validar(esquemaEdicaoPropriedade), editar);

rotasPropriedades.get('/:id/membros', listarMembros);
rotasPropriedades.patch('/:id/membros/:usuarioId', validar(esquemaPapel), mudarPapel);
rotasPropriedades.delete('/:id/membros/:usuarioId', removerMembro);

rotasPropriedades.post('/:id/convites', gerar);

rotasPropriedades.get('/:id/talhoes', listarTalhoes);
