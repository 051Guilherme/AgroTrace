import { Link } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { AvisoEnvio } from '../components/AvisoEnvio';
import { Icone } from '../components/Icone';
import { PilulaEnvio } from '../components/PilulaEnvio';
import { SeletorPropriedade } from '../components/SeletorPropriedade';
import { SemPropriedade } from '../components/SemPropriedade';
import { useDados } from '../contexts/DadosContext';
import { contar, nomeDoLote } from '../services/formato';
import { Lote } from '../types';

function CartaoLote({ lote, talhao }: { lote: Lote; talhao?: string }) {
  const aguardando = lote.historico.filter((evento) => !evento.hash_atual).length;
  const colhido = lote.historico.some((evento) => evento.tipo === 'colheita');
  return (
    <li>
      <Link to={`/lotes/${lote.client_uuid}`} className="cartao flex items-center gap-4 p-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-verde-claro">
          <img src="/logo/folha.svg" alt="" className="h-8" />
        </span>
        <div className="min-w-0 grow">
          <h2 className="break-words text-lg font-semibold">{nomeDoLote(lote)}</h2>
          <p className="text-sm text-suave">
            {lote.id && `Lote ${lote.id} · `}
            {talhao} · {contar(lote.historico.length, 'manejo', 'manejos')}
          </p>
          {aguardando > 0 && (
            <span className="mr-2 mt-1.5 inline-flex items-center gap-1 rounded-lg bg-dourado/30 px-2 py-0.5 text-sm font-semibold">
              <Icone nome="relogio" className="h-4 w-4" />
              {aguardando} aguardando envio
            </span>
          )}
          {colhido && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-verde-claro px-2 py-0.5 text-sm font-semibold text-verde">
              <Icone nome="certo" className="h-4 w-4" />
              Colhido
            </span>
          )}
        </div>
        <Icone nome="avancar" className="h-5 w-5 text-suave" />
      </Link>
    </li>
  );
}

export function MeusLotes() {
  const { propriedades, propriedade, pendentes, encerrar } = useDados();

  function sair() {
    const aviso = `${contar(pendentes.length, 'registro ainda não foi enviado', 'registros ainda não foram enviados')}. Tudo fica guardado neste aparelho até você entrar de novo. Sair mesmo assim?`;
    if (pendentes.length === 0 || window.confirm(aviso)) {
      encerrar();
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="bg-escuro">
        <div className="mx-auto flex max-w-md items-center justify-between px-5 py-3">
          <p className="flex items-center gap-2.5 text-xl font-bold text-creme">
            <img src="/logo/folha.svg" alt="" className="h-8" />
            <span>
              Agro<span className="text-dourado">Trace</span>
            </span>
          </p>
          <div className="flex items-center gap-1">
            <PilulaEnvio />
            <button type="button" onClick={sair} className="min-h-11 px-2 font-semibold text-creme underline">
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-5 py-6">
        <AvisoEnvio />
        <h1 className="text-2xl font-bold">Meus lotes</h1>
        <AvisoCarga />

        {propriedades && !propriedade && <SemPropriedade />}
        <div className="mt-3">
          <SeletorPropriedade />
        </div>

        {propriedade && (
          <>
            <p className="mt-1 text-suave">
              {propriedade.nome} · {contar(propriedade.lotes.length, 'lote', 'lotes')}
            </p>
            <Link to="/propriedade" className="inline-block py-2.5 font-semibold text-verde underline">
              Ver propriedade e membros
            </Link>
            <Link to="/lotes/novo" className="botao mt-1">
              Novo lote
            </Link>
            {propriedade.lotes.length === 0 ? (
              <p className="cartao mt-4 p-4 text-suave">Nenhum lote registrado nesta propriedade.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {propriedade.lotes.map((lote) => (
                  <CartaoLote
                    key={lote.client_uuid}
                    lote={lote}
                    talhao={propriedade.talhoes.find((talhao) => talhao.client_uuid === lote.talhao_uuid)?.nome}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}
