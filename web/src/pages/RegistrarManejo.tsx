import { useParams } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { FormManejo } from '../components/FormManejo';
import { Topo } from '../components/Topo';
import { useDados, useLote } from '../contexts/DadosContext';
import { formatarData, nomeDoLote, NOMES_TIPO } from '../services/formato';

export function RegistrarManejo() {
  const { uuid, evento } = useParams();
  const { propriedades } = useDados();
  const lote = useLote(uuid)?.lote;
  const original = lote?.historico.find((item) => item.client_uuid === evento);
  const encontrado = lote && (!evento || original);

  return (
    <>
      <Topo titulo={evento ? 'Corrigir manejo' : 'Registrar manejo'} voltar={`/lotes/${uuid}`} />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <AvisoCarga />
        {propriedades && !encontrado && <p className="cartao p-4 text-suave">Registro não encontrado.</p>}
        {encontrado && (
          <>
            <p className="cartao p-4">
              <strong>{nomeDoLote(lote)}</strong> · {lote.id ? `Lote ${lote.id}` : 'Aguardando envio'}
              {original && (
                <span className="mt-1 block text-suave">
                  Corrigindo o manejo {original.sequencia}: {NOMES_TIPO[original.tipo]} de{' '}
                  {formatarData(original.data_evento)}
                </span>
              )}
            </p>
            <FormManejo key={evento ?? 'novo'} lote={lote} original={original} />
          </>
        )}
      </main>
    </>
  );
}
