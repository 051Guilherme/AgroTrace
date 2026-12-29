import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { Campo } from '../components/Campo';
import { Icone } from '../components/Icone';
import { MensagemErro } from '../components/MensagemErro';
import { SemPropriedade } from '../components/SemPropriedade';
import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';
import { useEnvio } from '../hooks/useEnvio';
import { useLocalizacao } from '../hooks/useLocalizacao';
import { useSync } from '../hooks/useSync';

export function NovoTalhao() {
  const { propriedades, propriedade } = useDados();
  const navegar = useNavigate();
  const sincronizar = useSync();
  const { enviando, erro, enviar } = useEnvio();
  const { posicao, buscando, erro: erroLocal, capturar } = useLocalizacao();
  const [clientUuid] = useState(() => crypto.randomUUID());
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  useEffect(() => {
    if (posicao) {
      setLatitude(posicao.latitude.toFixed(7));
      setLongitude(posicao.longitude.toFixed(7));
    }
  }, [posicao]);

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nome = String(new FormData(evento.currentTarget).get('nome'));
    enviar(async () => {
      await sincronizar({
        talhoes: [
          {
            client_uuid: clientUuid,
            propriedade_id: propriedade!.id,
            nome,
            latitude: Number(latitude),
            longitude: Number(longitude),
          },
        ],
      });
      navegar('/lotes/novo', { replace: true, state: { talhao: clientUuid } });
    });
  }

  return (
    <>
      <Topo titulo="Novo talhão" voltar="/lotes/novo" />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <AvisoCarga />
        {propriedades && !propriedade && <SemPropriedade />}
        {propriedade && (
          <form onSubmit={salvar} className="space-y-4">
            <p className="text-suave">
              Um talhão é uma área de plantio de <strong className="text-texto">{propriedade.nome}</strong>.
            </p>
            <Campo rotulo="Nome do talhão" name="nome" maxLength={120} placeholder="Talhão 4 · perto do açude" />

            <section className="cartao space-y-4 p-4">
              <h2 className="font-semibold">Localização</h2>
              <button type="button" onClick={capturar} disabled={buscando} className="botao-claro disabled:opacity-60">
                <Icone nome="local" />
                {buscando ? 'Buscando…' : 'Usar minha localização'}
              </button>
              {posicao && <p className="text-sm text-suave">Precisão de {posicao.precisao} m.</p>}
              <MensagemErro texto={erroLocal} />
              <div className="grid grid-cols-2 gap-3">
                <Campo
                  rotulo="Latitude"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  value={latitude}
                  onChange={(evento) => setLatitude(evento.target.value)}
                />
                <Campo
                  rotulo="Longitude"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  value={longitude}
                  onChange={(evento) => setLongitude(evento.target.value)}
                />
              </div>
              <p className="text-sm text-suave">A localização exata nunca aparece na página pública.</p>
            </section>

            <MensagemErro texto={erro} />
            <button type="submit" disabled={enviando} className="botao">
              {enviando ? 'Aguarde…' : 'Criar talhão'}
            </button>
          </form>
        )}
      </main>
    </>
  );
}
