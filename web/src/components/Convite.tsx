import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { useEnvio } from '../hooks/useEnvio';
import { compartilhar } from '../services/compartilhar';
import { formatarData } from '../services/formato';
import { ConviteGerado, Propriedade } from '../types';
import { Icone } from './Icone';
import { MensagemErro } from './MensagemErro';

export function Convite({ propriedade }: { propriedade: Propriedade }) {
  const api = useApi();
  const { enviando, erro, enviar } = useEnvio();
  const [convite, setConvite] = useState<ConviteGerado | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function gerar() {
    setAviso(null);
    enviar(async () => {
      setConvite(await api<ConviteGerado>(`/propriedades/${propriedade.id}/convites`, { metodo: 'POST' }));
    });
  }

  async function enviarCodigo({ codigo }: ConviteGerado) {
    setAviso(null);
    const text = `Use o código ${codigo} para entrar em ${propriedade.nome} no AgroTrace. Vale 7 dias e só uma vez.`;
    setAviso(await compartilhar('Código', codigo, { title: 'Convite do AgroTrace', text }));
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-verde">Convite</h2>
      {convite && (
        <div className="rounded-2xl border border-verde bg-white p-4 text-center">
          <p className="text-sm font-semibold text-suave">Código gerado agora</p>
          <p className="my-2 font-mono text-3xl font-semibold tracking-widest">{convite.codigo}</p>
          <p className="mb-3 text-sm text-suave">Vale até {formatarData(convite.expira_em)} · uso único</p>
          <button type="button" onClick={() => enviarCodigo(convite)} className="botao-claro">
            <Icone nome="compartilhar" />
            Compartilhar código
          </button>
          <p role="status" className="mt-2 text-sm text-suave">
            {aviso}
          </p>
        </div>
      )}
      <MensagemErro texto={erro} />
      <button type="button" onClick={gerar} disabled={enviando} className="botao">
        Gerar convite
      </button>
    </section>
  );
}
