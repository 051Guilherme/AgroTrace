import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { pool } from './config/db';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros';
import { rotasAuth } from './routes/auth.routes';
import { rotasConvites } from './routes/convites.routes';
import { rotasLotes } from './routes/lotes.routes';
import { rotasPropriedades } from './routes/propriedades.routes';
import { rotasPublico } from './routes/publico.routes';
import { rotasSync } from './routes/sync.routes';

export const app = express();

app.use(cors({ origin: env.WEB_URL }));
app.use(express.json({ limit: '1mb' }));

app.get('/saude', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', banco: 'ok' });
  } catch (erro) {
    console.error(erro);
    res.status(503).json({ api: 'ok', banco: 'indisponível' });
  }
});

app.use('/auth', rotasAuth);
app.use('/propriedades', rotasPropriedades);
app.use('/convites', rotasConvites);
app.use('/lotes', rotasLotes);
app.use('/sync', rotasSync);
app.use('/publico', rotasPublico);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
