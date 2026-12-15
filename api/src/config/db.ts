import mysql, { PoolConnection } from 'mysql2/promise';
import { env } from './env';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  ssl: env.DB_SSL ? { rejectUnauthorized: true } : undefined,
  allowPublicKeyRetrieval: !env.DB_SSL,
  timezone: 'Z',
  waitForConnections: true,
  connectionLimit: 10,
});

pool.on('connection', (conexao) => {
  conexao.query("SET time_zone = '+00:00'");
});

export async function emTransacao<T>(tarefa: (conexao: PoolConnection) => Promise<T>) {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();
    const resultado = await tarefa(conexao);
    await conexao.commit();
    return resultado;
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}
