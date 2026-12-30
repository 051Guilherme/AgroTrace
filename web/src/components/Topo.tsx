import { Link } from 'react-router-dom';
import { Icone } from './Icone';
import { PilulaEnvio } from './PilulaEnvio';

export function Topo({ titulo, voltar }: { titulo: string; voltar: string }) {
  return (
    <header className="bg-escuro print:hidden">
      <div className="mx-auto flex max-w-md items-center gap-2 px-3 py-3 text-creme">
        <Link to={voltar} aria-label="Voltar" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl">
          <Icone nome="voltar" className="h-6 w-6" />
        </Link>
        <h1 className="min-w-0 grow break-words text-xl font-semibold">{titulo}</h1>
        <PilulaEnvio />
      </div>
    </header>
  );
}
