import { useCallback, useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi';
import { mensagemDoErro } from '../services/api';
import { contar, formatarDataHora } from '../services/formato';
import { Verificacao } from '../types';
import { Icone } from './Icone';

export function SeloCadeia({ loteId }: { loteId: number }) {
  const api = useApi();
  const [verificacao, setVerificacao] = useState<Verificacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const verificar = useCallback(async () => {
    setErro(null);
    setVerificacao(null);
    try {
      setVerificacao(await api<Verificacao>(`/lotes/${loteId}/verificar`));
    } catch (falha) {
      setErro(mensagemDoErro(falha));
    }
  }, [api, loteId]);

  useEffect(() => {
    verificar();
  }, [verificar]);

  if (erro) {
    return (
      <div role="alert" className="cartao p-4 text-sm">
        <p>Não foi possível verificar a cadeia. {erro}</p>
        <button type="button" onClick={verificar} className="min-h-11 font-semibold text-verde underline">
          Verificar de novo
        </button>
      </div>
    );
  }

  if (!verificacao) {
    return <p className="rounded-2xl bg-verde-claro p-4 text-suave">Verificando a cadeia…</p>;
  }

  const { integra } = verificacao;
  return (
    <div
      role="status"
      className={`flex items-center gap-4 rounded-2xl p-4 ${integra ? 'bg-verde-claro text-verde' : 'bg-erro/10 text-erro'}`}
    >
      <Icone nome={integra ? 'escudo' : 'alerta'} className="h-7 w-7" />
      <div>
        <p className="text-lg font-semibold">
          {integra ? 'Cadeia íntegra' : `Cadeia alterada no manejo ${verificacao.sequencia_falha}`}
        </p>
        <p className="text-sm text-suave">
          Verificada em {formatarDataHora(verificacao.verificado_em)}
          {integra && ` · ${contar(verificacao.total_eventos, 'elo conferido', 'elos conferidos')}`}
        </p>
      </div>
    </div>
  );
}
