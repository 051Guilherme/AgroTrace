import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useApi } from '../hooks/useApi';
import { mensagemDoErro } from '../services/api';
import { Propriedade } from '../types';

interface ValorDados {
  propriedades: Propriedade[] | null;
  propriedade?: Propriedade;
  erro: string | null;
  carregar: () => Promise<void>;
  escolher: (id: number) => void;
}

const DadosContext = createContext<ValorDados | null>(null);

export function DadosProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [propriedades, setPropriedades] = useState<Propriedade[] | null>(null);
  const [escolhida, escolher] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const dados = await api<{ propriedades: Propriedade[] }>('/sync');
      setPropriedades(dados.propriedades);
    } catch (falha) {
      setErro(mensagemDoErro(falha));
    }
  }, [api]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const propriedade = propriedades?.find((item) => item.id === escolhida) ?? propriedades?.[0];

  const valor = useMemo(
    () => ({ propriedades, propriedade, erro, carregar, escolher }),
    [propriedades, propriedade, erro, carregar],
  );
  return <DadosContext.Provider value={valor}>{children}</DadosContext.Provider>;
}

export function useDados() {
  const valor = useContext(DadosContext);
  if (!valor) {
    throw new Error('useDados precisa estar dentro de DadosProvider.');
  }
  return valor;
}

export function useLote(uuid?: string) {
  const { propriedades } = useDados();
  for (const propriedade of propriedades ?? []) {
    const lote = propriedade.lotes.find((item) => item.client_uuid === uuid);
    if (lote) {
      return { lote, propriedade, talhao: propriedade.talhoes.find((talhao) => talhao.id === lote.talhao_id) };
    }
  }
  return null;
}
