import { z } from 'zod';

const id = z.coerce.number({ error: 'Id inválido.' }).int('Id inválido.').positive('Id inválido.');

export const esquemaParamsLote = z.object({ id });

export const esquemaFiltroLotes = z.object({
  propriedade_id: id.optional(),
});
