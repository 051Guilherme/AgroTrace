import { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDados } from '../contexts/DadosContext';
import { useApi } from '../hooks/useApi';
import { useEnvio } from '../hooks/useEnvio';
import { Propriedade } from '../types';
import { Campo } from './Campo';
import { MensagemErro } from './MensagemErro';

export function FormPropriedade({ propriedade }: { propriedade?: Propriedade }) {
  const api = useApi();
  const navegar = useNavigate();
  const { carregar, escolher } = useDados();
  const { enviando, erro, enviar } = useEnvio();

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = new FormData(evento.currentTarget);
    const corpo = {
      nome: formulario.get('nome'),
      municipio: formulario.get('municipio'),
      exibir_localizacao: formulario.has('exibir_localizacao'),
    };
    enviar(async () => {
      const salva = await (propriedade
        ? api<Propriedade>(`/propriedades/${propriedade.id}`, { metodo: 'PATCH', corpo })
        : api<Propriedade>('/propriedades', { metodo: 'POST', corpo }));
      escolher(salva.id);
      await carregar();
      navegar('/propriedade', { replace: true });
    });
  }

  return (
    <form onSubmit={salvar} className="cartao space-y-4 p-5">
      <MensagemErro texto={erro} />
      <Campo rotulo="Nome da propriedade" name="nome" defaultValue={propriedade?.nome} minLength={2} maxLength={120} />
      <Campo rotulo="Município" name="municipio" defaultValue={propriedade?.municipio} minLength={2} maxLength={120} />
      <label className="flex min-h-11 gap-3">
        <input
          type="checkbox"
          name="exibir_localizacao"
          defaultChecked={propriedade?.exibir_localizacao}
          className="mt-0.5 h-6 w-6 shrink-0 accent-verde"
        />
        <span>
          Mostrar a região aproximada no mapa da página pública
          <span className="block text-sm text-suave">
            Cerca de 1 km. Desmarcado, aparece só o município. A localização exata nunca é exibida.
          </span>
        </span>
      </label>
      <button type="submit" disabled={enviando} className="botao">
        {enviando ? 'Aguarde…' : propriedade ? 'Salvar' : 'Criar propriedade'}
      </button>
    </form>
  );
}
