import { z } from 'zod';
import { ALFABETO, TAMANHO_CODIGO, normalizarCodigo } from '../utils/codigo';

const formatoCodigo = new RegExp(`^[${ALFABETO}]{${TAMANHO_CODIGO}}$`);

export const esquemaAceiteConvite = z.object({
  codigo: z
    .string({ error: 'Informe o código do convite.' })
    .transform(normalizarCodigo)
    .pipe(z.string().regex(formatoCodigo, 'Código inválido. Ele tem 8 letras e números, como K7PM-2XQA.')),
});

export type DadosAceiteConvite = z.infer<typeof esquemaAceiteConvite>;
