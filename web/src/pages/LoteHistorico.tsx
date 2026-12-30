import { Link, useParams } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { Icone } from '../components/Icone';
import { LinhaDoTempo } from '../components/LinhaDoTempo';
import { SeloCadeia } from '../components/SeloCadeia';
import { Topo } from '../components/Topo';
import { useDados, useLote } from '../contexts/DadosContext';
import { formatarData, nomeDoLote } from '../services/formato';

function Dado({ rotulo, valor }: { rotulo: string; valor?: string | number }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-semibold uppercase text-suave">{rotulo}</dt>
      <dd className="break-words font-semibold">{valor ?? '—'}</dd>
    </div>
  );
}

export function LoteHistorico() {
  const { uuid } = useParams();
  const { propriedades } = useDados();
  const encontrado = useLote(uuid);

  if (!encontrado) {
    return (
      <>
        <Topo titulo="Lote" voltar="/" />
        <main className="mx-auto max-w-md px-5 py-6">
          <AvisoCarga />
          {propriedades && <p className="cartao p-4 text-suave">Lote não encontrado.</p>}
        </main>
      </>
    );
  }

  const { lote, propriedade, talhao } = encontrado;
  const plantio = lote.historico.find((evento) => evento.tipo === 'plantio');

  return (
    <>
      <Topo titulo={nomeDoLote(lote)} voltar="/" />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <AvisoCarga />
        <dl className="cartao grid grid-cols-2 gap-4 p-4">
          <Dado rotulo="Lote" valor={lote.id ?? 'Aguardando envio'} />
          <Dado rotulo="Talhão" valor={talhao?.nome} />
          <Dado rotulo="Propriedade" valor={propriedade.nome} />
          <Dado rotulo="Plantio" valor={plantio && formatarData(plantio.data_evento)} />
        </dl>

        {lote.id ? (
          <SeloCadeia key={lote.historico.filter((evento) => evento.hash_atual).length} loteId={lote.id} />
        ) : (
          <p className="rounded-2xl bg-dourado/20 p-4 text-sm">
            Este lote ainda está só neste aparelho. A cadeia e a etiqueta ficam disponíveis após sincronizar.
          </p>
        )}

        <div className={lote.id ? 'grid grid-cols-[3fr_2fr] gap-3' : ''}>
          <Link to={`/lotes/${lote.client_uuid}/manejo`} className="botao">
            Registrar manejo
          </Link>
          {lote.id && (
            <Link to={`/lotes/${lote.client_uuid}/etiqueta`} className="botao-claro">
              <Icone nome="qrcode" />
              Etiqueta
            </Link>
          )}
        </div>

        <section>
          <h2 className="text-xl font-semibold">Histórico</h2>
          {lote.historico.length === 0 ? (
            <p className="cartao mt-3 p-4 text-suave">Nenhum manejo registrado neste lote.</p>
          ) : (
            <LinhaDoTempo loteUuid={lote.client_uuid} historico={lote.historico} />
          )}
        </section>
      </main>
    </>
  );
}
