import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';
import { formatarData, nomeDoLote, NOMES_TIPO } from '../services/formato';
import { ItemFila } from '../types';

function descrever({ lista, item }: ItemFila) {
  if (lista === 'talhoes') {
    return { titulo: `Talhão: ${item.nome}`, detalhe: null };
  }
  if (lista === 'lotes') {
    return { titulo: `Lote: ${nomeDoLote(item)}`, detalhe: null };
  }
  const quantidade = item.quantidade === null ? null : `${item.quantidade.toLocaleString('pt-BR')} ${item.unidade ?? ''}`;
  return {
    titulo: `${NOMES_TIPO[item.tipo]} de ${formatarData(item.data_evento)}`,
    detalhe: [item.descricao, quantidade, item.motivo].filter(Boolean).join(' · '),
  };
}

export function Envio() {
  const { pendentes, recusados, sincronizando, erro, carregar, descartar } = useDados();

  function apagar(item: ItemFila) {
    if (window.confirm(`Apagar "${descrever(item).titulo}" deste aparelho? Ele não foi gravado no servidor.`)) {
      descartar(item.ordem);
    }
  }

  return (
    <>
      <Topo titulo="Envio dos registros" voltar="/" />
      <main className="mx-auto max-w-md space-y-6 px-5 py-6">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Para enviar</h2>
          {pendentes.length === 0 ? (
            <p className="cartao p-4 text-suave">Tudo enviado.</p>
          ) : (
            <>
              <ul className="cartao divide-y divide-borda px-4">
                {pendentes.map((item) => {
                  const { titulo, detalhe } = descrever(item);
                  return (
                    <li key={item.ordem} className="break-words py-3">
                      <p className="font-semibold">{titulo}</p>
                      {detalhe && <p className="text-sm text-suave">{detalhe}</p>}
                    </li>
                  );
                })}
              </ul>
              {erro && !sincronizando && (
                <p role="status" className="rounded-2xl bg-dourado/20 p-4 text-sm">
                  {erro}
                </p>
              )}
              <p className="text-sm text-suave">
                Ficam guardados neste aparelho e são enviados sozinhos quando houver internet, com o app aberto.
              </p>
              <button type="button" onClick={carregar} disabled={sincronizando} className="botao">
                {sincronizando ? 'Enviando…' : 'Enviar agora'}
              </button>
            </>
          )}
        </section>

        {recusados.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Não enviados</h2>
            <p className="text-sm text-suave">O servidor recusou estes registros. Eles não aparecem no histórico.</p>
            <ul className="cartao divide-y divide-borda px-4">
              {recusados.map((item) => {
                const { titulo, detalhe } = descrever(item);
                return (
                  <li key={item.ordem} className="break-words py-3">
                    <p className="font-semibold">{titulo}</p>
                    {detalhe && <p className="text-sm text-suave">{detalhe}</p>}
                    <p className="mt-1 text-sm font-semibold text-erro">{item.motivo}</p>
                    <button
                      type="button"
                      onClick={() => apagar(item)}
                      aria-label={`Apagar da lista: ${titulo}`}
                      className="min-h-11 text-sm font-semibold text-verde underline"
                    >
                      Apagar da lista
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
