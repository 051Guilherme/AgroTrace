import { Link } from 'react-router-dom';
import { useDados } from '../contexts/DadosContext';
import { contar } from '../services/formato';
import { Icone } from './Icone';

export function PilulaEnvio() {
  const { pendentes, recusados } = useDados();
  if (pendentes.length === 0 && recusados.length === 0) {
    return null;
  }
  return (
    <Link
      to="/envio"
      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-dourado/20 px-3 text-sm font-semibold text-dourado"
    >
      <Icone nome={pendentes.length > 0 ? 'semSinal' : 'alerta'} />
      {pendentes.length > 0
        ? `${pendentes.length} para enviar`
        : contar(recusados.length, 'não enviado', 'não enviados')}
    </Link>
  );
}
