import { z } from 'zod';
import { TIPOS_EVENTO } from '../utils/canonico';

const uuid = (campo: string) => z.uuid({ error: `${campo} inválido.` });

const textoOpcional = (campo: string, maximo: number) =>
  z
    .string({ error: `${campo} deve ser um texto.` })
    .trim()
    .max(maximo, `${campo} pode ter no máximo ${maximo} caracteres.`)
    .transform((valor) => valor || null)
    .nullish();

const latitude = z
  .number({ error: 'A latitude deve ser um número.' })
  .min(-90, 'A latitude deve estar entre -90 e 90.')
  .max(90, 'A latitude deve estar entre -90 e 90.');

const longitude = z
  .number({ error: 'A longitude deve ser um número.' })
  .min(-180, 'A longitude deve estar entre -180 e 180.')
  .max(180, 'A longitude deve estar entre -180 e 180.');

export const esquemaTalhaoSync = z.object({
  client_uuid: uuid('client_uuid'),
  propriedade_id: z.number({ error: 'Informe a propriedade.' }).int('Propriedade inválida.').positive('Propriedade inválida.'),
  nome: z
    .string({ error: 'Informe o nome do talhão.' })
    .trim()
    .min(1, 'Informe o nome do talhão.')
    .max(120, 'O nome do talhão pode ter no máximo 120 caracteres.'),
  latitude,
  longitude,
});

export const esquemaLoteSync = z.object({
  client_uuid: uuid('client_uuid'),
  talhao_uuid: uuid('talhao_uuid'),
  cultura: z
    .string({ error: 'Informe a cultura.' })
    .trim()
    .min(2, 'A cultura precisa ter pelo menos 2 caracteres.')
    .max(80, 'A cultura pode ter no máximo 80 caracteres.'),
  variedade: textoOpcional('A variedade', 80),
});

export const esquemaEventoSync = z
  .object({
    client_uuid: uuid('client_uuid'),
    lote_uuid: uuid('lote_uuid'),
    autor_id: z.number({ error: 'Informe o autor.' }).int('Autor inválido.').positive('Autor inválido.'),
    tipo: z.enum(TIPOS_EVENTO, { error: 'Tipo de manejo inválido.' }),
    corrige_evento_uuid: uuid('corrige_evento_uuid').nullish(),
    data_evento: z.iso.datetime({ offset: true, error: 'A data do manejo deve estar no formato ISO 8601.' }),
    descricao: textoOpcional('A descrição', 500),
    quantidade: z.number({ error: 'A quantidade deve ser um número.' }).nonnegative('A quantidade não pode ser negativa.').nullish(),
    unidade: textoOpcional('A unidade', 20),
    latitude: latitude.nullish(),
    longitude: longitude.nullish(),
    motivo: textoOpcional('O motivo', 500),
  })
  .refine((evento) => (evento.tipo === 'correcao') === Boolean(evento.corrige_evento_uuid), {
    error: 'Só a correção aponta um evento corrigido, e toda correção precisa apontar um.',
    path: ['corrige_evento_uuid'],
  })
  .refine((evento) => evento.tipo !== 'correcao' || Boolean(evento.motivo), {
    error: 'Informe o motivo da correção.',
    path: ['motivo'],
  })
  .refine((evento) => (evento.latitude == null) === (evento.longitude == null), {
    error: 'Informe a latitude e a longitude juntas.',
    path: ['latitude'],
  });

const lista = z.array(z.unknown(), { error: 'Envie uma lista.' }).max(500, 'Envie no máximo 500 itens de cada tipo por vez.').default([]);

export const esquemaSync = z.object({
  talhoes: lista,
  lotes: lista,
  eventos: lista,
});

export type DadosSync = z.infer<typeof esquemaSync>;
export type TalhaoSync = z.infer<typeof esquemaTalhaoSync>;
export type LoteSync = z.infer<typeof esquemaLoteSync>;
export type EventoSync = z.infer<typeof esquemaEventoSync>;
