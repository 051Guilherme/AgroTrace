import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });
z.config(z.locales.pt());

const esquemaEnv = z.object({
  PORT: z.coerce.number().int().positive().default(3333),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().min(1),
  DB_SSL: z.stringbool().default(false),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'Use um número seguido de s, m, h ou d, por exemplo 7d.')
    .default('7d'),

  WEB_URL: z.url(),

  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_USER: z.string().min(1),
  SMTP_PASS: z.string().min(1),
  EMAIL_FROM: z.string().min(1),

  SEED_SENHA: z.string().min(8).max(72).optional(),
});

const resultado = esquemaEnv.safeParse(process.env);

if (!resultado.success) {
  console.error('Configuração inválida no arquivo .env:');
  console.error(z.prettifyError(resultado.error));
  process.exit(1);
}

export const env = resultado.data;
