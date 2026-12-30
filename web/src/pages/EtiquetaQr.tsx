import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { Icone } from '../components/Icone';
import { Topo } from '../components/Topo';
import { useDados, useLote } from '../contexts/DadosContext';
import { useApi } from '../hooks/useApi';
import { mensagemDoErro } from '../services/api';
import { compartilhar } from '../services/compartilhar';
import { nomeDoLote } from '../services/formato';
import { Etiqueta } from '../types';

export function EtiquetaQr() {
  const { uuid } = useParams();
  const api = useApi();
  const { propriedades } = useDados();
  const encontrado = useLote(uuid);
  const loteId = encontrado?.lote.id;
  const [etiqueta, setEtiqueta] = useState<Etiqueta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const gerar = useCallback(async () => {
    if (!loteId) {
      return;
    }
    setErro(null);
    try {
      setEtiqueta(await api<Etiqueta>(`/lotes/${loteId}/etiqueta`));
    } catch (falha) {
      setErro(mensagemDoErro(falha));
    }
  }, [api, loteId]);

  useEffect(() => {
    gerar();
  }, [gerar]);

  async function enviarLink({ link, ...lote }: Etiqueta) {
    setAviso(null);
    setAviso(await compartilhar('Link', link, { title: `Origem: ${nomeDoLote(lote)}`, url: link }));
  }

  return (
    <>
      <Topo titulo="Etiqueta do lote" voltar={`/lotes/${uuid}`} />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6 print:m-0 print:p-0">
        <AvisoCarga />
        {propriedades && !loteId && (
          <p className="cartao p-4 text-suave">
            {encontrado ? 'Etiqueta disponível após sincronizar.' : 'Lote não encontrado.'}
          </p>
        )}

        {erro && (
          <div role="alert" className="cartao space-y-3 p-4">
            <p>{erro}</p>
            <button type="button" onClick={gerar} className="botao">
              Tentar de novo
            </button>
          </div>
        )}

        {loteId && !etiqueta && !erro && <p className="text-suave">Gerando a etiqueta…</p>}

        {etiqueta && (
          <>
            <p className="text-suave print:hidden">Prévia da etiqueta para colar na caixa ou na embalagem.</p>

            <section className="flex items-center gap-3 rounded-2xl border border-dashed border-suave bg-white p-3 print:w-[90mm]">
              <img src={etiqueta.qrcode} alt="QR Code da página pública do lote" className="w-36 shrink-0" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold">
                  <img src="/logo/folha.svg" alt="" className="h-5" />
                  <span>
                    Agro<span className="text-verde">Trace</span>
                  </span>
                </p>
                <p className="mt-1 break-words text-lg font-bold leading-tight">{nomeDoLote(etiqueta)}</p>
                <p className="mt-1 break-words text-sm text-suave">{etiqueta.propriedade.nome}</p>
                <p className="break-words text-sm text-suave">{etiqueta.propriedade.municipio}</p>
                <p className="mt-1 text-sm font-semibold">Lote {etiqueta.lote_id}</p>
                <p className="mt-1 text-xs text-suave">Escaneie e veja a origem</p>
              </div>
            </section>

            <section className="cartao p-4 print:hidden">
              <h2 className="text-sm font-semibold uppercase text-suave">Link público</h2>
              <p className="mt-1 break-all font-mono text-sm">{etiqueta.link}</p>
              <p className="mt-3 flex gap-2.5 text-sm text-suave">
                <Icone nome="cadeado" />O código é um token aleatório de 128 bits: ninguém consegue adivinhar o link de
                outros lotes.
              </p>
            </section>

            <div className="grid grid-cols-2 gap-3 print:hidden">
              <button type="button" onClick={() => window.print()} className="botao gap-2">
                <Icone nome="imprimir" />
                Imprimir
              </button>
              <button type="button" onClick={() => enviarLink(etiqueta)} className="botao-claro">
                <Icone nome="compartilhar" />
                Compartilhar
              </button>
            </div>
            <p role="status" className="text-center text-sm text-suave print:hidden">
              {aviso}
            </p>
          </>
        )}
      </main>
    </>
  );
}
