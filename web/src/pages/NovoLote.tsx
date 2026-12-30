import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { Campo } from '../components/Campo';
import { Icone } from '../components/Icone';
import { MensagemErro } from '../components/MensagemErro';
import { SemPropriedade } from '../components/SemPropriedade';
import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';
import { useSessao } from '../contexts/SessaoContext';
import { useEnvio } from '../hooks/useEnvio';
import { dataDeHoje, dataParaIso } from '../services/formato';

export function NovoLote() {
  const { sessao } = useSessao();
  const { propriedades, propriedade, guardar } = useDados();
  const navegar = useNavigate();
  const { state } = useLocation();
  const { enviando, erro, enviar } = useEnvio();
  const [loteUuid] = useState(() => crypto.randomUUID());
  const [plantioUuid] = useState(() => crypto.randomUUID());

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = new FormData(evento.currentTarget);
    const texto = (nome: string) => String(formulario.get(nome));
    enviar(async () => {
      await guardar([
        {
          lista: 'lotes',
          item: {
            client_uuid: loteUuid,
            talhao_uuid: texto('talhao'),
            cultura: texto('cultura'),
            variedade: texto('variedade') || null,
          },
        },
        {
          lista: 'eventos',
          item: {
            client_uuid: plantioUuid,
            lote_uuid: loteUuid,
            autor_id: sessao!.usuario.id,
            tipo: 'plantio',
            corrige_evento_uuid: null,
            data_evento: dataParaIso(texto('data')),
            descricao: null,
            quantidade: null,
            unidade: null,
            latitude: null,
            longitude: null,
            motivo: null,
          },
        },
      ]);
      navegar(`/lotes/${loteUuid}`, { replace: true });
    });
  }

  return (
    <>
      <Topo titulo="Novo lote" voltar="/" />
      <main className="mx-auto max-w-md space-y-4 px-5 py-6">
        <AvisoCarga />
        {propriedades && !propriedade && <SemPropriedade />}

        {propriedade?.talhoes.length === 0 && (
          <div className="cartao space-y-3 p-4">
            <p>
              Todo lote fica em um talhão, e <strong>{propriedade.nome}</strong> ainda não tem nenhum.
            </p>
            <Link to="/talhoes/novo" className="botao">
              Criar talhão
            </Link>
          </div>
        )}

        {propriedade && propriedade.talhoes.length > 0 && (
          <form onSubmit={salvar} className="space-y-4">
            <p className="text-suave">
              Um lote é cada plantio que você quer rastrear, do plantio à colheita. Este fica em{' '}
              <strong className="text-texto">{propriedade.nome}</strong>.
            </p>
            <div>
              <label htmlFor="talhao" className="mb-1.5 block text-sm font-semibold text-suave">
                Talhão
              </label>
              <select
                id="talhao"
                name="talhao"
                required
                defaultValue={state?.talhao}
                className="min-h-12 w-full rounded-xl border border-borda bg-white px-3 text-base"
              >
                {propriedade.talhoes.map((talhao) => (
                  <option key={talhao.client_uuid} value={talhao.client_uuid}>
                    {talhao.nome}
                  </option>
                ))}
              </select>
              <Link to="/talhoes/novo" className="inline-block py-2.5 font-semibold text-verde underline">
                Novo talhão
              </Link>
            </div>
            <Campo rotulo="Cultura" name="cultura" minLength={2} maxLength={80} placeholder="Alface" />
            <Campo rotulo="Variedade (opcional)" name="variedade" required={false} maxLength={80} placeholder="Crespa" />
            <Campo rotulo="Data do plantio" name="data" type="date" max={dataDeHoje()} defaultValue={dataDeHoje()} />
            <p className="cartao flex items-center gap-3 p-4">
              <Icone nome="qrcode" className="h-6 w-6 text-verde" />
              <span>
                Depois do envio, o lote ganha um <strong>QR Code único</strong> para a etiqueta. Sem internet, ele fica salvo
                no aparelho.
              </span>
            </p>
            <MensagemErro texto={erro} />
            <button type="submit" disabled={enviando} className="botao">
              {enviando ? 'Aguarde…' : 'Criar lote'}
            </button>
          </form>
        )}
      </main>
    </>
  );
}
