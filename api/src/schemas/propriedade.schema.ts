import { z } from 'zod';

const nome = z
  .string({ error: 'Informe o nome da propriedade.' })
  .trim()
  .min(2, 'O nome da propriedade precisa ter pelo menos 2 caracteres.')
  .max(120, 'O nome da propriedade pode ter no máximo 120 caracteres.');

const municipio = z
  .string({ error: 'Informe o município.' })
  .trim()
  .min(2, 'O município precisa ter pelo menos 2 caracteres.')
  .max(120, 'O município pode ter no máximo 120 caracteres.');

const exibirLocalizacao = z.boolean({ error: 'exibir_localizacao deve ser verdadeiro ou falso.' });

export const esquemaNovaPropriedade = z.object({
  nome,
  municipio,
  exibir_localizacao: exibirLocalizacao.default(false),
});

export const esquemaEdicaoPropriedade = z
  .object({
    nome: nome.optional(),
    municipio: municipio.optional(),
    exibir_localizacao: exibirLocalizacao.optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo para alterar.');

export const esquemaPapel = z.object({
  papel: z.enum(['dono', 'membro'], { error: 'O papel deve ser "dono" ou "membro".' }),
});

const id = z.coerce.number({ error: 'Id inválido.' }).int('Id inválido.').positive('Id inválido.');

export const esquemaParamsPropriedade = z.object({ id });
export const esquemaParamsMembro = z.object({ id, usuarioId: id });

export type DadosNovaPropriedade = z.infer<typeof esquemaNovaPropriedade>;
export type DadosEdicaoPropriedade = z.infer<typeof esquemaEdicaoPropriedade>;
export type Papel = z.infer<typeof esquemaPapel>['papel'];
