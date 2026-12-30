import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDados } from '../contexts/DadosContext';
import { useSessao } from '../contexts/SessaoContext';
import { useEnvio } from '../hooks/useEnvio';
import { useLocalizacao } from '../hooks/useLocalizacao';
import { dataDeHoje, dataParaIso } from '../services/formato';
import { Evento, Lote, TipoEvento } from '../types';
import { AreaTexto } from './AreaTexto';
import { Campo } from './Campo';
import { Icone } from './Icone';
import { MensagemErro } from './MensagemErro';

const TIPOS: { tipo: TipoEvento; rotulo: string }[] = [
  { tipo: 'plantio', rotulo: 'Plantio' },
  { tipo: 'adubacao', rotulo: 'Adubação' },
  { tipo: 'irrigacao', rotulo: 'Irrigação' },
  { tipo: 'defensivo', rotulo: 'Defensivo' },
  { tipo: 'colheita', rotulo: 'Colheita' },
  { tipo: 'outro', rotulo: 'Outro' },
];

export function FormManejo({ lote, original }: { lote: Lote; original?: Evento }) {
  const { sessao } = useSessao();
  const navegar = useNavigate();
  const { guardar } = useDados();
  const { enviando, erro, enviar } = useEnvio();
  const { posicao, buscando, erro: erroLocal, capturar } = useLocalizacao();
  const [clientUuid] = useState(() => crypto.randomUUID());
  const [quantidade, setQuantidade] = useState(original?.quantidade?.toString() ?? '');

  useEffect(() => {
    if (!original) {
      capturar();
    }
  }, [original, capturar]);

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = new FormData(evento.currentTarget);
    const texto = (nome: string) => String(formulario.get(nome) ?? '');
    enviar(async () => {
      await guardar([
        {
          lista: 'eventos',
          item: {
            client_uuid: clientUuid,
            lote_uuid: lote.client_uuid,
            autor_id: sessao!.usuario.id,
            tipo: original ? 'correcao' : (texto('tipo') as TipoEvento),
            corrige_evento_uuid: original?.client_uuid ?? null,
            data_evento: original ? new Date().toISOString() : dataParaIso(texto('data')),
            descricao: texto('descricao') || null,
            quantidade: quantidade === '' ? null : Number(quantidade),
            unidade: quantidade === '' ? null : texto('unidade'),
            latitude: posicao?.latitude ?? null,
            longitude: posicao?.longitude ?? null,
            motivo: texto('motivo') || null,
          },
        },
      ]);
      navegar(`/lotes/${lote.client_uuid}`, { replace: true });
    });
  }

  return (
    <form onSubmit={salvar} className="space-y-4">
      {!original && (
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-suave">Tipo de manejo</legend>
            <div className="grid grid-cols-3 gap-2">
              {TIPOS.map(({ tipo, rotulo }) => (
                <label
                  key={tipo}
                  className="relative grid min-h-12 cursor-pointer place-items-center rounded-xl border border-borda bg-white px-1 font-semibold focus-within:ring-2 focus-within:ring-dourado has-[:checked]:border-verde has-[:checked]:bg-verde has-[:checked]:text-white"
                >
                  <input type="radio" name="tipo" value={tipo} required className="absolute inset-0 opacity-0" />
                  {rotulo}
                </label>
              ))}
            </div>
          </fieldset>
          <Campo rotulo="Data do manejo" name="data" type="date" max={dataDeHoje()} defaultValue={dataDeHoje()} />
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Campo
          rotulo="Quantidade (opcional)"
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          required={false}
          value={quantidade}
          onChange={(evento) => setQuantidade(evento.target.value)}
        />
        <Campo
          rotulo="Unidade"
          name="unidade"
          maxLength={20}
          placeholder="kg"
          autoCapitalize="none"
          required={quantidade !== ''}
          defaultValue={original?.unidade ?? ''}
        />
      </div>

      <AreaTexto rotulo="Descrição (opcional)" name="descricao" defaultValue={original?.descricao ?? ''} />

      {original ? (
        <AreaTexto rotulo="Motivo da correção" name="motivo" required placeholder="Quantidade digitada errada." />
      ) : (
        <div role="status" className="cartao flex items-center gap-3 p-4">
          <Icone nome="local" className="h-6 w-6 text-verde" />
          <div className="min-w-0 grow">
            <p className="font-semibold">
              {posicao ? 'Localização capturada' : buscando ? 'Buscando a localização…' : 'Sem localização'}
            </p>
            <p className="text-sm text-suave">
              {posicao
                ? `Precisão de ${posicao.precisao} m`
                : `${erroLocal ? `${erroLocal} ` : ''}Você pode salvar mesmo sem ela.`}
            </p>
          </div>
          {!posicao && !buscando && (
            <button type="button" onClick={capturar} className="min-h-11 shrink-0 font-semibold text-verde underline">
              Tentar
            </button>
          )}
        </div>
      )}

      <p className="text-sm text-suave">
        Depois de salvo, o registro não pode ser alterado nem apagado. Um erro é corrigido com outro registro, e os dois
        aparecem no histórico e na página pública.
      </p>
      <MensagemErro texto={erro} />
      <button type="submit" disabled={enviando} className="botao">
        {enviando ? 'Aguarde…' : original ? 'Salvar correção' : 'Salvar registro'}
      </button>
    </form>
  );
}
