import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Icone } from '../components/Icone';
import { ItemTempo } from '../components/ItemTempo';
import { MapaRegiao } from '../components/MapaRegiao';
import { chamarApi, ErroApi, mensagemDoErro } from '../services/api';
import { formatarData, formatarDataHora, nomeDoLote, NOMES_TIPO } from '../services/formato';
import { EventoPublico, LotePublico } from '../types';

function Selo({ selo }: Pick<LotePublico, 'selo'>) {
  return (
    <section className={`flex gap-4 rounded-2xl p-4 text-creme ${selo.integra ? 'bg-escuro' : 'bg-erro'}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${selo.integra ? 'bg-verde' : 'bg-black/20'}`}>
        <Icone nome={selo.integra ? 'escudo' : 'alerta'} className="h-7 w-7" />
      </span>
      <div>
        <h2 className="text-lg font-semibold">{selo.integra ? 'Registros verificados' : 'Registros alterados'}</h2>
        <p className="text-sm">
          {selo.integra
            ? 'Nenhum registro foi alterado depois de enviado.'
            : 'A verificação encontrou um registro alterado depois do envio. Não confie neste histórico.'}{' '}
          Verificado em {formatarDataHora(selo.verificado_em)}.
        </p>
      </div>
    </section>
  );
}

function DataDoLote({ rotulo, evento }: { rotulo: string; evento?: EventoPublico }) {
  return (
    <div className="cartao p-3">
      <dt className="text-sm font-semibold uppercase text-suave">{rotulo}</dt>
      <dd className="font-semibold">{evento ? formatarData(evento.data_evento) : '—'}</dd>
    </div>
  );
}

function Conteudo({ dados }: { dados: LotePublico }) {
  const { propriedade, lote, localizacao, linha_do_tempo: eventos, selo } = dados;
  return (
    <>
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-verde">Origem do alimento</p>
        <h1 className="mt-1 break-words text-3xl font-bold">{nomeDoLote(lote)}</h1>
        <p className="mt-2 text-suave">
          Produzido por <strong className="text-texto">{propriedade.nome}</strong>, agricultura familiar em{' '}
          {propriedade.municipio}.
        </p>
      </section>

      <dl className="grid grid-cols-2 gap-3">
        <DataDoLote rotulo="Plantio" evento={eventos.find((evento) => evento.tipo === 'plantio')} />
        <DataDoLote rotulo="Colheita" evento={eventos.filter((evento) => evento.tipo === 'colheita').at(-1)} />
      </dl>

      {eventos.length > 0 && <Selo selo={selo} />}

      <section>
        <h2 className="text-xl font-semibold">Linha do tempo</h2>
        {eventos.length === 0 ? (
          <p className="cartao mt-3 p-4 text-suave">Nenhum manejo registrado neste lote.</p>
        ) : (
          <ol className="mt-3">
            {eventos
              .map((evento, indice) => (
                <ItemTempo
                  key={indice}
                  numero={indice + 1}
                  titulo={
                    evento.corrige
                      ? `Correção: ${NOMES_TIPO[evento.corrige.tipo]} de ${formatarData(evento.corrige.data_evento)}`
                      : NOMES_TIPO[evento.tipo]
                  }
                  data={evento.data_evento}
                  descricao={evento.descricao}
                  quantidade={evento.quantidade}
                  unidade={evento.unidade}
                  motivo={evento.motivo}
                  corrigido={evento.corrigido}
                >
                  {evento.corrigido && (
                    <p className="mt-2 text-sm font-semibold text-verde">
                      Corrigido pelo produtor · registro original preservado
                    </p>
                  )}
                </ItemTempo>
              ))
              .reverse()}
          </ol>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Onde foi produzido</h2>
        {localizacao ? <MapaRegiao {...localizacao} /> : <p className="cartao mt-3 p-4">{propriedade.municipio}</p>}
        <p className="mt-3 text-sm text-suave">
          Para proteger a privacidade da família, a localização exata da lavoura não é exibida.
        </p>
      </section>

      <footer className="border-t border-borda pt-4 text-sm text-suave">
        <p>Rastreabilidade de vegetais frescos conforme a INC nº 2/2018 (ANVISA/MAPA).</p>
        <p>Registros protegidos por encadeamento SHA-256 · AgroTrace</p>
      </footer>
    </>
  );
}

export function PaginaPublica() {
  const { token } = useParams();
  const [dados, setDados] = useState<LotePublico | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setDados(await chamarApi<LotePublico>(`/publico/lotes/${token}`));
    } catch (falha) {
      setErro(falha);
    }
  }, [token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const naoEncontrado = erro instanceof ErroApi && erro.status === 404;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-borda bg-white">
        <p className="mx-auto flex max-w-md items-center gap-2.5 px-5 py-4 text-xl font-bold">
          <img src="/logo/folha.svg" alt="" className="h-8" />
          <span>
            Agro<span className="text-verde">Trace</span>
          </span>
        </p>
      </header>

      <main className="mx-auto max-w-md space-y-5 px-5 py-6">
        {dados && <Conteudo dados={dados} />}
        {!dados && !erro && <p className="text-suave">Carregando…</p>}
        {!dados && Boolean(erro) && (
          <div role="alert" className="cartao space-y-3 p-4">
            {naoEncontrado ? (
              <p>Lote não encontrado. Confira se o QR Code foi lido por inteiro.</p>
            ) : (
              <>
                <p>{mensagemDoErro(erro)}</p>
                <button type="button" onClick={carregar} className="botao">
                  Tentar de novo
                </button>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
