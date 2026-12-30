import { ItemFila, Propriedade, ResultadoSync } from '../types';

let conexao: Promise<IDBDatabase> | null = null;

function abrir() {
  conexao ??= new Promise<IDBDatabase>((resolver, rejeitar) => {
    const pedido = indexedDB.open('agrotrace', 1);
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore('copias');
      const fila = pedido.result.createObjectStore('fila', { keyPath: 'ordem', autoIncrement: true });
      fila.createIndex('usuario_id', 'usuario_id');
      fila.createIndex('client_uuid', 'client_uuid', { unique: true });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => {
      conexao = null;
      rejeitar(pedido.error);
    };
  });
  return conexao;
}

async function executar<T>(modo: IDBTransactionMode, acao: (copias: IDBObjectStore, fila: IDBObjectStore) => IDBRequest<T> | void) {
  const banco = await abrir();
  return new Promise<T>((resolver, rejeitar) => {
    const transacao = banco.transaction(['copias', 'fila'], modo);
    const pedido = acao(transacao.objectStore('copias'), transacao.objectStore('fila'));
    transacao.oncomplete = () => resolver(pedido?.result as T);
    transacao.onabort = () => rejeitar(transacao.error);
  });
}

export function lerCopia(usuarioId: number) {
  return executar<Propriedade[] | undefined>('readonly', (copias) => copias.get(usuarioId));
}

export function apagarCopia(usuarioId: number) {
  return executar<void>('readwrite', (copias) => {
    copias.delete(usuarioId);
  });
}

export function lerFila(usuarioId: number) {
  return executar<ItemFila[]>('readonly', (_, fila) => fila.index('usuario_id').getAll(usuarioId));
}

export function adicionarNaFila(itens: Omit<ItemFila, 'ordem'>[]) {
  return executar<void>('readwrite', (_, fila) => {
    itens.forEach((item) => fila.add(item));
  });
}

export function apagarDaFila(ordem: number) {
  return executar<void>('readwrite', (_, fila) => {
    fila.delete(ordem);
  });
}

export function marcarRecusados(enviados: ItemFila[], resposta: ResultadoSync) {
  return executar<void>('readwrite', (_, fila) => {
    for (const enviado of enviados) {
      const resultado = resposta[enviado.lista].find((item) => item.client_uuid === enviado.client_uuid);
      if (resultado?.status === 'recusado') {
        fila.put({ ...enviado, motivo: resultado.motivo ?? 'O servidor recusou o registro.' });
      }
    }
  });
}

export function concluirSincronizacao(usuarioId: number, propriedades: Propriedade[], gravados: ItemFila[]) {
  return executar<void>('readwrite', (copias, fila) => {
    copias.put(propriedades, usuarioId);
    gravados.forEach((item) => fila.delete(item.ordem));
  });
}
