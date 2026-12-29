export interface Usuario {
  id: number;
  nome: string;
  email: string;
}

export interface Sessao {
  usuario: Usuario;
  token: string;
}

export type Papel = 'dono' | 'membro';

export type TipoEvento = 'plantio' | 'adubacao' | 'irrigacao' | 'defensivo' | 'colheita' | 'outro' | 'correcao';

export interface Membro {
  usuario_id: number;
  nome: string;
  papel: Papel;
}

export interface Talhao {
  id: number;
  client_uuid: string;
  nome: string;
  latitude: number;
  longitude: number;
  criado_em: string;
}

export interface Evento {
  id: number;
  client_uuid: string;
  sequencia: number;
  tipo: TipoEvento;
  data_evento: string;
  sincronizado_em: string;
  autor: { id: number; nome: string | null };
  descricao: string | null;
  quantidade: number | null;
  unidade: string | null;
  latitude: number | null;
  longitude: number | null;
  motivo: string | null;
  corrige_evento_uuid: string | null;
  corrigido_por: string[];
  hash_atual: string;
}

export interface Lote {
  id: number;
  client_uuid: string;
  talhao_id: number;
  talhao_uuid: string;
  cultura: string;
  variedade: string | null;
  token_publico: string;
  criado_por: number;
  criado_em: string;
  historico: Evento[];
}

export interface Propriedade {
  id: number;
  nome: string;
  municipio: string;
  exibir_localizacao: boolean;
  papel: Papel;
  membros: Membro[];
  talhoes: Talhao[];
  lotes: Lote[];
}

export interface Verificacao {
  integra: boolean;
  sequencia_falha: number | null;
  total_eventos: number;
  verificado_em: string;
}

export interface Etiqueta {
  lote_id: number;
  cultura: string;
  variedade: string | null;
  propriedade: { nome: string; municipio: string };
  link: string;
  qrcode: string;
}

export interface Localizacao {
  latitude: number;
  longitude: number;
}

export interface EventoPublico {
  tipo: TipoEvento;
  data_evento: string;
  descricao: string | null;
  quantidade: number | null;
  unidade: string | null;
  localizacao: Localizacao | null;
  corrigido: boolean;
  corrige: { tipo: TipoEvento; data_evento: string } | null;
  motivo: string | null;
}

export interface LotePublico {
  propriedade: { nome: string; municipio: string };
  lote: { cultura: string; variedade: string | null; criado_em: string };
  localizacao: Localizacao | null;
  linha_do_tempo: EventoPublico[];
  selo: { integra: boolean; total_eventos: number; verificado_em: string };
}

export interface ConviteGerado {
  codigo: string;
  expira_em: string;
}

export interface EnvioSync {
  talhoes?: { client_uuid: string; propriedade_id: number; nome: string; latitude: number; longitude: number }[];
  lotes?: { client_uuid: string; talhao_uuid: string; cultura: string; variedade: string | null }[];
  eventos?: {
    client_uuid: string;
    lote_uuid: string;
    autor_id: number;
    tipo: TipoEvento;
    corrige_evento_uuid?: string | null;
    data_evento: string;
    descricao?: string | null;
    quantidade?: number | null;
    unidade?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    motivo?: string | null;
  }[];
}

export interface ItemSync {
  client_uuid: string | null;
  status: 'aceito' | 'ignorado' | 'recusado';
  motivo?: string;
}

export interface ResultadoSync {
  talhoes: ItemSync[];
  lotes: ItemSync[];
  eventos: ItemSync[];
}
