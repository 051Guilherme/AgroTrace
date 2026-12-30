import { Link } from 'react-router-dom';
import { useDados } from '../contexts/DadosContext';
import { contar } from '../services/formato';

export function AvisoEnvio() {
  const { propriedades, pendentes, recusados, erro, semRede } = useDados();
  const quantos = contar(pendentes.length, 'registro será enviado', 'registros serão enviados');

  return (
    <>
      {propriedades && erro && (
        <p role="status" className="mb-4 rounded-2xl bg-dourado/20 p-4 text-sm">
          {semRede ? 'Você está sem internet. ' : `${erro} `}
          {pendentes.length > 0
            ? `${quantos} assim que houver conexão.`
            : 'Estes são os dados salvos neste aparelho.'}
        </p>
      )}
      {recusados.length > 0 && (
        <p role="alert" className="mb-4 rounded-2xl bg-erro/10 p-4 text-sm text-erro">
          {contar(recusados.length, 'registro não foi enviado', 'registros não foram enviados')}.{' '}
          <Link to="/envio" className="inline-block py-1 font-semibold underline">
            Ver o motivo
          </Link>
        </p>
      )}
    </>
  );
}
