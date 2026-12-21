import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { ErroApp } from '../middlewares/erros';
import { lerCanonico } from '../utils/canonico';
import { conferirCadeia } from './lote.service';

interface LinhaLotePublico extends RowDataPacket {
  id: number;
  cultura: string;
  variedade: string | null;
  criado_em: Date;
  latitude: string;
  longitude: string;
  propriedade_nome: string;
  municipio: string;
  exibir_localizacao: number;
}

interface LinhaTexto extends RowDataPacket {
  dados_canonicos: string;
}

function arredondar(valor: number) {
  return Math.round(valor * 100) / 100;
}

export async function buscarLote(tokenPublico: string) {
  const [lotes] = await pool.execute<LinhaLotePublico[]>(
    `SELECT l.id, l.cultura, l.variedade, l.criado_em, t.latitude, t.longitude,
            p.nome AS propriedade_nome, p.municipio, p.exibir_localizacao
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN propriedades p ON p.id = t.propriedade_id
      WHERE l.token_publico = ?`,
    [tokenPublico],
  );
  const lote = lotes[0];
  if (!lote) {
    throw new ErroApp(404, 'Lote não encontrado.');
  }

  const exibirLocalizacao = Boolean(lote.exibir_localizacao);
  const localizar = (latitude: number | null, longitude: number | null) =>
    exibirLocalizacao && latitude !== null && longitude !== null
      ? { latitude: arredondar(latitude), longitude: arredondar(longitude) }
      : null;

  const [linhas] = await pool.execute<LinhaTexto[]>(
    'SELECT dados_canonicos FROM eventos_lote WHERE lote_id = ? ORDER BY data_evento, sequencia',
    [lote.id],
  );
  const eventos = linhas.map((linha) => lerCanonico(linha.dados_canonicos));
  const porUuid = new Map(eventos.map((evento) => [evento.client_uuid, evento]));
  const corrigidos = new Set(eventos.map((evento) => evento.corrige_evento_uuid));

  const linhaDoTempo = eventos.map((evento) => {
    const original = evento.corrige_evento_uuid ? porUuid.get(evento.corrige_evento_uuid) : undefined;
    return {
      tipo: evento.tipo,
      data_evento: evento.data_evento,
      descricao: evento.descricao,
      quantidade: evento.quantidade,
      unidade: evento.unidade,
      localizacao: localizar(evento.latitude, evento.longitude),
      corrigido: corrigidos.has(evento.client_uuid),
      corrige: original ? { tipo: original.tipo, data_evento: original.data_evento } : null,
      motivo: evento.motivo,
    };
  });

  const cadeia = await conferirCadeia(lote.id);

  return {
    propriedade: { nome: lote.propriedade_nome, municipio: lote.municipio },
    lote: { cultura: lote.cultura, variedade: lote.variedade, criado_em: lote.criado_em },
    localizacao: localizar(Number(lote.latitude), Number(lote.longitude)),
    linha_do_tempo: linhaDoTempo,
    selo: { integra: cadeia.integra, total_eventos: cadeia.total_eventos, verificado_em: new Date() },
  };
}
