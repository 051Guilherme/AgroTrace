import { randomInt } from 'crypto';

export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TAMANHO_CODIGO = 8;

export function gerarCodigo() {
  let codigo = '';
  for (let i = 0; i < TAMANHO_CODIGO; i++) {
    codigo += ALFABETO[randomInt(ALFABETO.length)];
  }
  return codigo;
}

export function formatarCodigo(codigo: string) {
  return `${codigo.slice(0, 4)}-${codigo.slice(4)}`;
}

export function normalizarCodigo(texto: string) {
  return texto.replace(/[\s-]/g, '').toUpperCase();
}
