import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApi } from '../hooks/useApi';
import { ErroApi, mensagemDoErro } from '../services/api';
import {
  adicionarNaFila,
  apagarCopia,
  apagarDaFila,
  concluirSincronizacao,
  lerCopia,
  lerFila,
  marcarRecusados,
} from '../services/banco';
import { juntarPendentes } from '../services/pendentes';
import { ItemFila, NovoItem, Propriedade, ResultadoSync, Usuario } from '../types';
import { useSessao } from './SessaoContext';

const ITENS_POR_ENVIO = 100;
const INTERVALO = 60000;

interface ValorDados {
  propriedades: Propriedade[] | null;
  propriedade?: Propriedade;
  pendentes: ItemFila[];
  recusados: ItemFila[];
  sincronizando: boolean;
  semRede: boolean;
  erro: string | null;
  carregar: () => Promise<void>;
  guardar: (itens: NovoItem[]) => Promise<void>;
  descartar: (ordem: number) => Promise<void>;
  encerrar: () => Promise<void>;
  escolher: (id: number) => void;
}

const DadosContext = createContext<ValorDados | null>(null);

function filtrar<L extends ItemFila['lista']>(itens: ItemFila[], lista: L) {
  return itens.filter((item) => item.lista === lista).map(({ item }) => item);
}

export function DadosProvider({ usuario, children }: { usuario: Usuario; children: ReactNode }) {
  const api = useApi();
  const { sair } = useSessao();
  const [copia, setCopia] = useState<Propriedade[] | null>(null);
  const [itens, setItens] = useState<ItemFila[]>([]);
  const [escolhida, escolher] = useState<number | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [falha, setFalha] = useState<unknown>(null);
  const ativo = useRef(true);
  const ultima = useRef<Promise<void>>(Promise.resolve());

  const sincronizar = useCallback(async () => {
    if (!ativo.current) {
      return;
    }
    setSincronizando(true);
    try {
      const fila = (await lerFila(usuario.id)).filter((item) => item.motivo === null);
      for (let inicio = 0; inicio < fila.length; inicio += ITENS_POR_ENVIO) {
        const parte = fila.slice(inicio, inicio + ITENS_POR_ENVIO);
        const resposta = await api<ResultadoSync>('/sync', {
          metodo: 'POST',
          corpo: { talhoes: filtrar(parte, 'talhoes'), lotes: filtrar(parte, 'lotes'), eventos: filtrar(parte, 'eventos') },
        });
        await marcarRecusados(parte, resposta);
      }

      const { propriedades } = await api<{ propriedades: Propriedade[] }>('/sync');
      if (!ativo.current) {
        return;
      }
      const recusadas = new Set((await lerFila(usuario.id)).filter((item) => item.motivo !== null).map((item) => item.ordem));
      await concluirSincronizacao(usuario.id, propriedades, fila.filter((item) => !recusadas.has(item.ordem)));
      const restante = await lerFila(usuario.id);
      setCopia(propriedades);
      setItens(restante);
      setFalha(null);
    } catch (erro) {
      setFalha(erro);
    } finally {
      setSincronizando(false);
    }
  }, [api, usuario.id]);

  const carregar = useCallback(() => {
    ultima.current = ultima.current.then(sincronizar);
    return ultima.current;
  }, [sincronizar]);

  useEffect(() => {
    ativo.current = true;
    Promise.all([lerCopia(usuario.id), lerFila(usuario.id)])
      .then(([salva, fila]) => {
        setCopia((atual) => atual ?? salva ?? null);
        setItens(fila);
      })
      .catch(setFalha)
      .then(carregar);

    const aoVoltar = () => {
      if (document.visibilityState === 'visible') {
        carregar();
      }
    };
    window.addEventListener('online', aoVoltar);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo.current = false;
      window.removeEventListener('online', aoVoltar);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [carregar, usuario.id]);

  const pendentes = useMemo(() => itens.filter((item) => item.motivo === null), [itens]);
  const recusados = useMemo(() => itens.filter((item) => item.motivo !== null), [itens]);
  const temPendentes = pendentes.length > 0;

  useEffect(() => {
    if (!temPendentes) {
      return;
    }
    const relogio = setInterval(carregar, INTERVALO);
    return () => clearInterval(relogio);
  }, [temPendentes, carregar]);

  const guardar = useCallback(
    async (novos: NovoItem[]) => {
      await adicionarNaFila(
        novos.map((novo) => ({ ...novo, client_uuid: novo.item.client_uuid, usuario_id: usuario.id, motivo: null })),
      );
      navigator.storage?.persist?.();
      setItens(await lerFila(usuario.id));
      carregar();
    },
    [usuario.id, carregar],
  );

  const descartar = useCallback(
    async (ordem: number) => {
      await apagarDaFila(ordem);
      setItens(await lerFila(usuario.id));
    },
    [usuario.id],
  );

  const encerrar = useCallback(async () => {
    ativo.current = false;
    await apagarCopia(usuario.id).catch(() => undefined);
    sair();
  }, [usuario.id, sair]);

  const propriedades = useMemo(() => copia && juntarPendentes(copia, pendentes, usuario), [copia, pendentes, usuario]);
  const propriedade = propriedades?.find((item) => item.id === escolhida) ?? propriedades?.[0];

  const valor = useMemo(
    () => ({
      propriedades,
      propriedade,
      pendentes,
      recusados,
      sincronizando,
      semRede: falha instanceof ErroApi && falha.status === 0,
      erro: falha ? mensagemDoErro(falha) : null,
      carregar,
      guardar,
      descartar,
      encerrar,
      escolher,
    }),
    [propriedades, propriedade, pendentes, recusados, sincronizando, falha, carregar, guardar, descartar, encerrar],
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
      return { lote, propriedade, talhao: propriedade.talhoes.find((talhao) => talhao.client_uuid === lote.talhao_uuid) };
    }
  }
  return null;
}
