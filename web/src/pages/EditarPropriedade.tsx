import { AvisoCarga } from '../components/AvisoCarga';
import { FormPropriedade } from '../components/FormPropriedade';
import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';

export function EditarPropriedade() {
  const { propriedade } = useDados();
  return (
    <>
      <Topo titulo="Editar propriedade" voltar="/propriedade" />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <AvisoCarga />
        {propriedade?.papel === 'dono' && <FormPropriedade key={propriedade.id} propriedade={propriedade} />}
        {propriedade?.papel === 'membro' && (
          <p className="cartao p-4 text-suave">Apenas os donos podem editar a propriedade.</p>
        )}
      </main>
    </>
  );
}
