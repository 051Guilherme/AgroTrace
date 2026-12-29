import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Sessao } from '../types';

const CHAVE = 'agrotrace.sessao';

interface ValorSessao {
  sessao: Sessao | null;
  aviso: string | null;
  entrar: (sessao: Sessao) => void;
  sair: (aviso?: string) => void;
}

const SessaoContext = createContext<ValorSessao | null>(null);

function lerSessao(): Sessao | null {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    return sessao?.token && sessao?.usuario ? sessao : null;
  } catch {
    return null;
  }
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState(lerSessao);
  const [aviso, setAviso] = useState<string | null>(null);

  const entrar = useCallback((nova: Sessao) => {
    localStorage.setItem(CHAVE, JSON.stringify(nova));
    setAviso(null);
    setSessao(nova);
  }, []);

  const sair = useCallback((motivo?: string) => {
    localStorage.removeItem(CHAVE);
    setAviso(motivo ?? null);
    setSessao(null);
  }, []);

  const valor = useMemo(() => ({ sessao, aviso, entrar, sair }), [sessao, aviso, entrar, sair]);
  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao() {
  const valor = useContext(SessaoContext);
  if (!valor) {
    throw new Error('useSessao precisa estar dentro de SessaoProvider.');
  }
  return valor;
}
