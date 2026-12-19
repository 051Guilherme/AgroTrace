import { createHash } from 'node:crypto';

export const HASH_INICIAL = '0'.repeat(64);

export function calcularHash(hashAnterior: string, dadosCanonicos: string) {
  return createHash('sha256').update(hashAnterior + dadosCanonicos).digest('hex');
}
