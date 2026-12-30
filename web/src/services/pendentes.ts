import { Evento, ItemFila, Propriedade, Usuario } from '../types';

export function juntarPendentes(copia: Propriedade[], pendentes: ItemFila[], usuario: Usuario) {
  const propriedades = structuredClone(copia);
  const talhoes = () => propriedades.flatMap((propriedade) => propriedade.talhoes);
  const lotes = () => propriedades.flatMap((propriedade) => propriedade.lotes);

  for (const pendente of pendentes) {
    if (pendente.lista === 'talhoes') {
      const { propriedade_id, ...talhao } = pendente.item;
      const propriedade = propriedades.find((item) => item.id === propriedade_id);
      if (propriedade && !talhoes().some((item) => item.client_uuid === talhao.client_uuid)) {
        propriedade.talhoes.push({ ...talhao, id: null });
      }
    }

    if (pendente.lista === 'lotes') {
      const lote = pendente.item;
      const propriedade = propriedades.find((item) => item.talhoes.some((talhao) => talhao.client_uuid === lote.talhao_uuid));
      if (propriedade && !lotes().some((item) => item.client_uuid === lote.client_uuid)) {
        propriedade.lotes.unshift({ ...lote, id: null, historico: [] });
      }
    }

    if (pendente.lista === 'eventos') {
      const { lote_uuid, autor_id, ...evento } = pendente.item;
      const historico = lotes().find((item) => item.client_uuid === lote_uuid)?.historico;
      if (historico && !historico.some((item) => item.client_uuid === evento.client_uuid)) {
        historico.find((item) => item.client_uuid === evento.corrige_evento_uuid)?.corrigido_por.push(evento.client_uuid);
        const novo: Evento = {
          ...evento,
          sequencia: historico.length + 1,
          autor: { id: autor_id, nome: usuario.nome },
          corrigido_por: [],
          hash_atual: null,
        };
        historico.push(novo);
        historico.sort((a, b) => a.data_evento.localeCompare(b.data_evento));
      }
    }
  }

  return propriedades;
}
