export const TIPOS_EVENTO = ['plantio', 'adubacao', 'irrigacao', 'defensivo', 'colheita', 'outro', 'correcao'] as const;

export type TipoEvento = (typeof TIPOS_EVENTO)[number];

export interface EventoCanonico {
  lote_uuid: string;
  client_uuid: string;
  autor_id: number;
  tipo: TipoEvento;
  corrige_evento_uuid: string | null;
  data_evento: string;
  descricao: string | null;
  quantidade: number | null;
  unidade: string | null;
  latitude: number | null;
  longitude: number | null;
  motivo: string | null;
}

export interface DadosEvento {
  lote_uuid: string;
  client_uuid: string;
  autor_id: number;
  tipo: TipoEvento;
  corrige_evento_uuid?: string | null;
  data_evento: string | Date;
  descricao?: string | null;
  quantidade?: number | null;
  unidade?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  motivo?: string | null;
}

export function montarCanonico(dados: DadosEvento) {
  const evento: EventoCanonico = {
    lote_uuid: dados.lote_uuid,
    client_uuid: dados.client_uuid,
    autor_id: dados.autor_id,
    tipo: dados.tipo,
    corrige_evento_uuid: dados.corrige_evento_uuid ?? null,
    data_evento: new Date(dados.data_evento).toISOString(),
    descricao: dados.descricao ?? null,
    quantidade: dados.quantidade ?? null,
    unidade: dados.unidade ?? null,
    latitude: dados.latitude ?? null,
    longitude: dados.longitude ?? null,
    motivo: dados.motivo ?? null,
  };
  return JSON.stringify(evento);
}

export function lerCanonico(texto: string): EventoCanonico {
  return JSON.parse(texto);
}
