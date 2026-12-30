import { Link } from 'react-router-dom';
import { NOMES_TIPO } from '../services/formato';
import { Evento } from '../types';
import { Icone } from './Icone';
import { ItemTempo } from './ItemTempo';

export function LinhaDoTempo({ loteUuid, historico }: { loteUuid: string; historico: Evento[] }) {
  const sequencias = new Map(historico.map((evento) => [evento.client_uuid, evento.sequencia]));

  return (
    <ol className="mt-3">
      {[...historico].reverse().map((evento) => (
        <ItemTempo
          key={evento.client_uuid}
          numero={evento.sequencia}
          titulo={
            evento.corrige_evento_uuid
              ? `Correção do manejo ${sequencias.get(evento.corrige_evento_uuid)}`
              : NOMES_TIPO[evento.tipo]
          }
          data={evento.data_evento}
          descricao={evento.descricao}
          quantidade={evento.quantidade}
          unidade={evento.unidade}
          motivo={evento.motivo}
          corrigido={evento.corrigido_por.length > 0}
          pendente={!evento.hash_atual}
        >
          {evento.autor.nome && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-verde">
              <Icone nome="pessoa" className="h-4 w-4" />
              por {evento.autor.nome}
            </p>
          )}
          {evento.corrigido_por.length === 0 && (
            <Link
              to={`/lotes/${loteUuid}/corrigir/${evento.client_uuid}`}
              aria-label={`Corrigir o manejo ${evento.sequencia}`}
              className="inline-block py-2.5 text-sm font-semibold text-verde underline"
            >
              Corrigir
            </Link>
          )}
          {evento.corrigido_por.length > 0 && (
            <p className="mt-2 inline-block rounded-lg bg-dourado/30 px-2 py-0.5 text-sm font-semibold">
              Corrigido pelo manejo {evento.corrigido_por.map((uuid) => sequencias.get(uuid)).join(', ')}
            </p>
          )}
          {evento.hash_atual ? (
            <p className="mt-2 font-mono text-xs text-suave" title={evento.hash_atual}>
              hash {evento.hash_atual.slice(0, 4)}…{evento.hash_atual.slice(-4)}
            </p>
          ) : (
            <p className="mt-2 flex w-fit items-center gap-1.5 rounded-lg bg-dourado/30 px-2 py-0.5 text-sm font-semibold">
              <Icone nome="relogio" className="h-4 w-4" />
              Aguardando envio · sem hash ainda
            </p>
          )}
        </ItemTempo>
      ))}
    </ol>
  );
}
