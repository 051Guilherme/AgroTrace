import { useDados } from '../contexts/DadosContext';
import { ErroApi } from '../services/api';
import { EnvioSync, ResultadoSync } from '../types';
import { useApi } from './useApi';

export function useSync() {
  const api = useApi();
  const { carregar } = useDados();

  return async (envio: EnvioSync) => {
    const resposta = await api<ResultadoSync>('/sync', { metodo: 'POST', corpo: envio });
    const recusado = [...resposta.talhoes, ...resposta.lotes, ...resposta.eventos].find((item) => item.status === 'recusado');
    if (recusado) {
      throw new ErroApi(422, recusado.motivo ?? 'O servidor recusou o registro.');
    }
    await carregar();
  };
}
