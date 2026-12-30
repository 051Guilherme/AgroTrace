import { useCallback } from 'react';
import { useSessao } from '../contexts/SessaoContext';
import { chamarApi, ErroApi, Opcoes } from '../services/api';

export function useApi() {
  const { sessao, sair } = useSessao();
  const token = sessao?.token;

  return useCallback(
    async <T,>(caminho: string, opcoes: Opcoes = {}) => {
      try {
        return await chamarApi<T>(caminho, { ...opcoes, token });
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 401) {
          sair(`${erro.message} Os registros não enviados continuam guardados neste aparelho.`);
        }
        throw erro;
      }
    },
    [token, sair],
  );
}
