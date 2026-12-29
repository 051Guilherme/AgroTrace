import { Lote, TipoEvento } from '../types';

export const NOMES_TIPO: Record<TipoEvento, string> = {
  plantio: 'Plantio',
  adubacao: 'Adubação',
  irrigacao: 'Irrigação',
  defensivo: 'Controle de pragas',
  colheita: 'Colheita',
  outro: 'Outro manejo',
  correcao: 'Correção',
};

export function nomeDoLote({ cultura, variedade }: Pick<Lote, 'cultura' | 'variedade'>) {
  return [cultura, variedade].filter(Boolean).join(' ');
}

export function formatarData(data: string) {
  return new Date(data).toLocaleDateString('pt-BR');
}

export function formatarDataHora(data: string) {
  return new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function contar(total: number, singular: string, plural: string) {
  return `${total} ${total === 1 ? singular : plural}`;
}

export function dataDeHoje() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export function dataParaIso(data: string) {
  return (data === dataDeHoje() ? new Date() : new Date(`${data}T12:00:00`)).toISOString();
}
