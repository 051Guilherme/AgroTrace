import { useDados } from '../contexts/DadosContext';
import { useSessao } from '../contexts/SessaoContext';
import { useApi } from '../hooks/useApi';
import { useEnvio } from '../hooks/useEnvio';
import { Membro, Papel, Propriedade } from '../types';
import { MensagemErro } from './MensagemErro';

export function SeloPapel({ papel }: { papel: Papel }) {
  return (
    <span
      className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-semibold ${papel === 'dono' ? 'bg-verde-claro text-verde' : 'bg-creme text-suave'}`}
    >
      {papel === 'dono' ? 'Dono' : 'Membro'}
    </span>
  );
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return [partes[0], partes.length > 1 ? partes[partes.length - 1] : ''].map((parte) => parte.charAt(0)).join('').toUpperCase();
}

export function Membros({ propriedade }: { propriedade: Propriedade }) {
  const { sessao } = useSessao();
  const { carregar } = useDados();
  const api = useApi();
  const { enviando, erro, enviar } = useEnvio();

  function mudarPapel(membro: Membro) {
    const papel: Papel = membro.papel === 'dono' ? 'membro' : 'dono';
    const pergunta =
      papel === 'dono'
        ? `Dar o papel de dono a ${membro.nome}? Donos editam a propriedade, geram convites e removem membros.`
        : `Tirar o papel de dono de ${membro.nome}?`;
    if (window.confirm(pergunta)) {
      enviar(async () => {
        await api(`/propriedades/${propriedade.id}/membros/${membro.usuario_id}`, { metodo: 'PATCH', corpo: { papel } });
        await carregar();
      });
    }
  }

  function remover(membro: Membro) {
    if (window.confirm(`Remover ${membro.nome} de ${propriedade.nome}? Os manejos já registrados continuam no histórico.`)) {
      enviar(async () => {
        await api(`/propriedades/${propriedade.id}/membros/${membro.usuario_id}`, { metodo: 'DELETE' });
        await carregar();
      });
    }
  }

  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-verde">Membros · {propriedade.membros.length}</h2>
      <ul className="cartao mb-3 mt-2 divide-y divide-borda px-4">
        {propriedade.membros.map((membro) => (
          <li key={membro.usuario_id} className="py-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-verde-claro font-semibold text-verde"
              >
                {iniciais(membro.nome)}
              </span>
              <div className="min-w-0 grow">
                <p className="break-words font-semibold">{membro.nome}</p>
                {membro.usuario_id === sessao?.usuario.id && <p className="text-sm text-suave">Você</p>}
              </div>
              <SeloPapel papel={membro.papel} />
            </div>
            {propriedade.papel === 'dono' && (
              <div className="flex gap-5 pl-14 text-sm font-semibold">
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => mudarPapel(membro)}
                  aria-label={`${membro.papel === 'dono' ? 'Tornar membro' : 'Tornar dono'}: ${membro.nome}`}
                  className="min-h-11 text-verde underline disabled:opacity-60"
                >
                  {membro.papel === 'dono' ? 'Tornar membro' : 'Tornar dono'}
                </button>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => remover(membro)}
                  aria-label={`Remover: ${membro.nome}`}
                  className="min-h-11 text-erro underline disabled:opacity-60"
                >
                  Remover
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <MensagemErro texto={erro} />
    </section>
  );
}
