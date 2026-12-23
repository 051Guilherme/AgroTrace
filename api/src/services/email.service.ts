import nodemailer from 'nodemailer';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { env } from '../config/env';

const transporte = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

interface LinhaUltimoElo extends RowDataPacket {
  lote_id: number;
  cultura: string;
  variedade: string | null;
  propriedade_id: number;
  propriedade_nome: string;
  sequencia: number;
  hash_atual: string;
  sincronizado_em: Date;
}

interface LinhaDono extends RowDataPacket {
  propriedade_id: number;
  nome: string;
  email: string;
}

function descreverLote(lote: LinhaUltimoElo) {
  const nome = lote.variedade ? `${lote.cultura} ${lote.variedade}` : lote.cultura;
  const data = lote.sincronizado_em.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  return [
    `${lote.propriedade_nome} · ${nome} (lote ${lote.lote_id})`,
    `  Sequência: ${lote.sequencia}`,
    `  Último hash: ${lote.hash_atual}`,
    `  Data: ${data} (horário de Brasília) · ${lote.sincronizado_em.toISOString()}`,
  ].join('\n');
}

export async function avisarDonos(loteIds: number[]) {
  if (loteIds.length === 0) {
    return;
  }

  const [lotes] = await pool.query<LinhaUltimoElo[]>(
    `SELECT l.id AS lote_id, l.cultura, l.variedade, p.id AS propriedade_id, p.nome AS propriedade_nome,
            e.sequencia, e.hash_atual, e.sincronizado_em
       FROM lotes l
       JOIN talhoes t ON t.id = l.talhao_id
       JOIN propriedades p ON p.id = t.propriedade_id
       JOIN eventos_lote e ON e.lote_id = l.id
      WHERE l.id IN (?)
        AND e.sequencia = (SELECT MAX(sequencia) FROM eventos_lote WHERE lote_id = l.id)
      ORDER BY p.nome, l.id`,
    [loteIds],
  );
  if (lotes.length === 0) {
    return;
  }

  const [donos] = await pool.query<LinhaDono[]>(
    `SELECT m.propriedade_id, u.nome, u.email
       FROM membros_propriedade m
       JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.papel = 'dono' AND m.propriedade_id IN (?)`,
    [[...new Set(lotes.map((lote) => lote.propriedade_id))]],
  );

  const porEmail = new Map<string, { nome: string; lotes: LinhaUltimoElo[] }>();
  for (const dono of donos) {
    const destino = porEmail.get(dono.email) ?? { nome: dono.nome, lotes: [] };
    destino.lotes.push(...lotes.filter((lote) => lote.propriedade_id === dono.propriedade_id));
    porEmail.set(dono.email, destino);
  }

  for (const [email, destino] of porEmail) {
    const texto = [
      `Olá, ${destino.nome}.`,
      '',
      'Uma sincronização acabou de registrar manejos nos lotes abaixo.',
      'Guarde este e-mail: ele é a sua cópia do último hash de cada lote, fora do servidor.',
      'Se um dia a verificação do lote mostrar outro hash para a mesma sequência, o histórico foi reescrito.',
      '',
      destino.lotes.map(descreverLote).join('\n\n'),
      '',
      'AgroTrace',
    ].join('\n');

    try {
      const info = await transporte.sendMail({
        from: env.EMAIL_FROM,
        to: email,
        subject: 'AgroTrace: último hash dos lotes sincronizados',
        text: texto,
      });

      const previa = nodemailer.getTestMessageUrl(info);
      if (previa) {
        console.log(`E-mail aos donos enviado. Prévia: ${previa}`);
      }
    } catch (erro) {
      console.error('Não foi possível enviar o e-mail a um dono:', erro);
    }
  }
}
