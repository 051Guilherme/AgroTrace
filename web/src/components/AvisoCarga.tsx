import { useDados } from '../contexts/DadosContext';

export function AvisoCarga() {
  const { propriedades, erro, sincronizando, carregar } = useDados();
  if (propriedades) {
    return null;
  }
  if (erro && !sincronizando) {
    return (
      <div role="alert" className="cartao mt-4 space-y-3 p-4">
        <p>{erro}</p>
        <button type="button" onClick={carregar} className="botao">
          Tentar de novo
        </button>
      </div>
    );
  }
  return <p className="mt-2 text-suave">Carregando…</p>;
}
