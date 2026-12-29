import { FormPropriedade } from '../components/FormPropriedade';
import { Topo } from '../components/Topo';

export function NovaPropriedade() {
  return (
    <>
      <Topo titulo="Nova propriedade" voltar="/" />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <FormPropriedade />
        <p className="px-2 text-sm text-suave">Você será o dono e poderá convidar outras pessoas. Precisa de internet.</p>
      </main>
    </>
  );
}
