import { FormEvent, ReactNode, useState } from 'react';
import { useSessao } from '../contexts/SessaoContext';
import { chamarApi, mensagemDoErro } from '../services/api';
import { Sessao } from '../types';
import { Icone } from './Icone';
import { MensagemErro } from './MensagemErro';

interface Props {
  titulo: string;
  botao: string;
  rota: '/auth/login' | '/auth/cadastro';
  children: ReactNode;
  rodape: ReactNode;
}

export function TelaAcesso({ titulo, botao, rota, children, rodape }: Props) {
  const { aviso, entrar } = useSessao();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const corpo = Object.fromEntries(new FormData(evento.currentTarget));
    setErro(null);
    setEnviando(true);
    try {
      entrar(await chamarApi<Sessao>(rota, { metodo: 'POST', corpo }));
    } catch (falha) {
      setErro(mensagemDoErro(falha));
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="bg-escuro px-6 pb-20 pt-14 text-center">
        <img src="/logo/folha.svg" alt="" className="mx-auto h-20" />
        <p className="mt-4 text-4xl font-bold text-creme">
          Agro<span className="text-dourado">Trace</span>
        </p>
        <p className="mt-2 text-creme/75">Do campo à mesa, com origem comprovada.</p>
      </header>

      <main className="mx-auto -mt-10 max-w-md px-5 pb-10">
        <form onSubmit={enviar} className="cartao space-y-4 p-5">
          <h1 className="text-xl font-bold">{titulo}</h1>
          <MensagemErro texto={erro ?? aviso} />
          {children}
          <button type="submit" className="botao" disabled={enviando}>
            {enviando ? 'Aguarde…' : botao}
          </button>
          <p className="text-center text-suave">{rodape}</p>
        </form>

        <p className="mt-5 flex gap-3 px-2 text-sm text-suave">
          <Icone nome="semSinal" />
          Criar conta e entrar precisam de internet.
        </p>
      </main>
    </div>
  );
}
