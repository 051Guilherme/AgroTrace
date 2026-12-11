import { app } from './app';
import { env } from './config/env';

app.listen(env.PORT, (erro) => {
  if (erro) {
    console.error(`Não foi possível ligar a API na porta ${env.PORT}:`, erro.message);
    process.exit(1);
  }

  console.log(`API do AgroTrace rodando em http://localhost:${env.PORT}`);
});
