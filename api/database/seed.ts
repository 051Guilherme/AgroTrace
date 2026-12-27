import { randomUUID } from 'node:crypto';
import { pool } from '../src/config/db';
import { env } from '../src/config/env';
import { ErroApp } from '../src/middlewares/erros';
import * as authService from '../src/services/auth.service';
import * as conviteService from '../src/services/convite.service';
import { verificar } from '../src/services/lote.service';
import * as propriedadeService from '../src/services/propriedade.service';
import { gravar } from '../src/services/sync.service';

const PESSOAS = {
  joao: { nome: 'João da Silva', email: 'joao@example.com' },
  maria: { nome: 'Maria da Silva', email: 'maria@example.com' },
  pedro: { nome: 'Pedro da Silva', email: 'pedro@example.com' },
};

const LOTES = [
  {
    cultura: 'Tomate',
    variedade: 'Cereja',
    talhao: { nome: 'Talhão 1', latitude: -29.7281364, longitude: -51.1014527 },
    eventos: [
      { autor: 'joao', tipo: 'plantio', data: '2026-07-05T08:10', descricao: 'Transplante das mudas para os canteiros.' },
      { autor: 'maria', tipo: 'adubacao', data: '2026-07-20T09:00', descricao: 'Esterco curtido.', quantidade: 8, unidade: 'kg' },
      {
        autor: 'maria',
        tipo: 'correcao',
        data: '2026-07-23T18:30',
        descricao: 'Esterco curtido.',
        quantidade: 80,
        unidade: 'kg',
        motivo: 'Quantidade digitada errada: 8 em vez de 80 kg.',
        corrige: 1,
      },
      { autor: 'pedro', tipo: 'irrigacao', data: '2026-08-02T07:00', descricao: 'Irrigação por gotejamento.' },
      { autor: 'joao', tipo: 'defensivo', data: '2026-08-18T17:20', descricao: 'Defensivo biológico à base de Bacillus thuringiensis.' },
      { autor: 'joao', tipo: 'colheita', data: '2026-10-12T07:30', descricao: 'Colheita manual, embalado em caixas de 3 kg.' },
    ],
  },
  {
    cultura: 'Alface',
    variedade: 'Crespa',
    talhao: { nome: 'Talhão 2', latitude: -29.7289713, longitude: -51.1021846 },
    eventos: [
      { autor: 'joao', tipo: 'plantio', data: '2026-09-02T08:00', descricao: 'Mudas plantadas nos canteiros.' },
      { autor: 'maria', tipo: 'adubacao', data: '2026-09-05T09:15', descricao: 'Composto orgânico.', quantidade: 10, unidade: 'kg' },
      { autor: 'joao', tipo: 'outro', data: '2026-09-08T08:40', descricao: 'Capina manual entre os canteiros.' },
      {
        autor: 'maria',
        tipo: 'correcao',
        data: '2026-09-11T19:00',
        descricao: 'Composto orgânico.',
        quantidade: 100,
        unidade: 'kg',
        motivo: 'Quantidade digitada errada: 10 em vez de 100 kg.',
        corrige: 1,
      },
      { autor: 'pedro', tipo: 'irrigacao', data: '2026-11-18T07:10', descricao: 'Gotejamento, 40 minutos.' },
    ],
  },
  {
    cultura: 'Couve',
    variedade: 'Manteiga',
    talhao: { nome: 'Talhão 3', latitude: -29.7296258, longitude: -51.1008391 },
    eventos: [
      { autor: 'maria', tipo: 'plantio', data: '2026-11-10T08:20', descricao: 'Mudas plantadas nos canteiros.' },
      { autor: 'pedro', tipo: 'irrigacao', data: '2026-11-17T07:00', descricao: 'Gotejamento, 30 minutos.' },
    ],
  },
] as const;

async function enviarItem(lista: 'talhoes' | 'lotes' | 'eventos', item: object, usuarioId: number) {
  const resultado = await gravar({ talhoes: [], lotes: [], eventos: [], [lista]: [item] }, usuarioId);
  const [gravado] = resultado[lista];
  if (gravado.status !== 'aceito') {
    throw new Error(`Item não gravado em ${lista}: ${gravado.motivo ?? gravado.status}`);
  }
  return gravado;
}

async function semear() {
  const senha = env.SEED_SENHA;
  if (!senha) {
    throw new ErroApp(400, 'Preencha SEED_SENHA no api/.env com a senha das contas de exemplo (8 caracteres ou mais).');
  }

  const { usuario: joao } = await authService.cadastrar({ ...PESSOAS.joao, senha });
  const { usuario: maria } = await authService.cadastrar({ ...PESSOAS.maria, senha });
  const { usuario: pedro } = await authService.cadastrar({ ...PESSOAS.pedro, senha });
  const ids = { joao: joao.id, maria: maria.id, pedro: pedro.id };

  const propriedade = await propriedadeService.criar(
    { nome: 'Sítio Boa Vista', municipio: 'São Leopoldo', exibir_localizacao: true },
    joao.id,
  );
  for (const membro of [maria, pedro]) {
    const convite = await conviteService.gerar(propriedade.id, joao.id);
    await conviteService.aceitar(convite.codigo.replace('-', ''), membro.id);
  }

  console.log(`${propriedade.nome} criado. Contas: ${Object.values(PESSOAS).map((pessoa) => pessoa.email).join(', ')}`);

  for (const { cultura, variedade, talhao, eventos } of LOTES) {
    const talhaoUuid = randomUUID();
    const loteUuid = randomUUID();
    await enviarItem('talhoes', { ...talhao, client_uuid: talhaoUuid, propriedade_id: propriedade.id }, joao.id);
    const lote = await enviarItem('lotes', { client_uuid: loteUuid, talhao_uuid: talhaoUuid, cultura, variedade }, joao.id);

    const uuids = eventos.map(() => randomUUID());
    for (const [indice, { autor, data, ...evento }] of eventos.entries()) {
      await enviarItem(
        'eventos',
        {
          ...evento,
          client_uuid: uuids[indice],
          lote_uuid: loteUuid,
          autor_id: ids[autor],
          data_evento: `${data}:00.000-03:00`,
          corrige_evento_uuid: 'corrige' in evento ? uuids[evento.corrige] : null,
          latitude: talhao.latitude,
          longitude: talhao.longitude,
        },
        ids[autor],
      );
    }

    const cadeia = await verificar(Number(lote.id), joao.id);
    if (!cadeia.integra) {
      throw new Error(`A cadeia do lote ${lote.id} não confere.`);
    }
    console.log(`${cultura} ${variedade}: ${cadeia.total_eventos} manejos, cadeia íntegra, token ${lote.token_publico}`);
  }
}

semear()
  .catch((erro) => {
    console.error(erro instanceof ErroApp ? erro.message : erro);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
