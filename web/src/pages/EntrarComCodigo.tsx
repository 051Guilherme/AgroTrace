import { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MensagemErro } from '../components/MensagemErro';
import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';
import { useApi } from '../hooks/useApi';
import { useEnvio } from '../hooks/useEnvio';

export function EntrarComCodigo() {
  const api = useApi();
  const navegar = useNavigate();
  const { carregar, escolher } = useDados();
  const { enviando, erro, enviar } = useEnvio();

  function aceitar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const codigo = new FormData(evento.currentTarget).get('codigo');
    enviar(async () => {
      const { id } = await api<{ id: number }>('/convites/aceitar', { metodo: 'POST', corpo: { codigo } });
      escolher(id);
      await carregar();
      navegar('/propriedade', { replace: true });
    });
  }

  return (
    <>
      <Topo titulo="Entrar com código" voltar="/" />
      <main className="mx-auto max-w-md px-5 py-6">
        <form onSubmit={aceitar} className="space-y-4">
          <p className="text-suave">Digite o código que o dono da propriedade enviou para você.</p>
          <div>
            <label htmlFor="codigo" className="mb-1.5 block text-sm font-semibold text-suave">
              Código do convite
            </label>
            <input
              id="codigo"
              name="codigo"
              required
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby="codigo-ajuda"
              className="min-h-16 w-full rounded-xl border border-borda bg-white px-3 text-center font-mono text-2xl font-semibold uppercase tracking-widest outline-none focus:border-verde focus:ring-1 focus:ring-verde"
            />
            <p id="codigo-ajuda" className="mt-1 text-sm text-suave">
              8 letras e números, sem 0, O, 1 e I
            </p>
          </div>
          <p className="cartao p-4">
            Vale <strong>7 dias</strong> e só pode ser usado <strong>uma vez</strong>.
          </p>
          <p className="rounded-2xl bg-dourado/20 p-4 text-sm">
            Entrar com código precisa de internet, para o servidor confirmar o convite.
          </p>
          <MensagemErro texto={erro} />
          <button type="submit" disabled={enviando} className="botao">
            {enviando ? 'Aguarde…' : 'Entrar na propriedade'}
          </button>
        </form>
      </main>
    </>
  );
}
