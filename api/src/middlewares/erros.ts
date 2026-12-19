import { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export class ErroApp extends Error {
  status: number;

  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

export const rotaNaoEncontrada: RequestHandler = (req, res) => {
  res.status(404).json({ erro: `Rota não encontrada: ${req.method} ${req.path}` });
};

export const tratarErros: ErrorRequestHandler = (erro, req, res, next) => {
  if (erro instanceof ErroApp) {
    res.status(erro.status).json({ erro: erro.message });
    return;
  }

  if (erro instanceof ZodError) {
    const detalhes = erro.issues.map((problema) => ({
      campo: problema.path.join('.'),
      mensagem: problema.message,
    }));
    res.status(400).json({ erro: 'Dados inválidos.', detalhes });
    return;
  }

  if (erro.type === 'entity.parse.failed') {
    res.status(400).json({ erro: 'O corpo da requisição não é um JSON válido.' });
    return;
  }

  if (erro.type === 'entity.too.large') {
    res.status(413).json({ erro: 'Envio grande demais. Mande os itens em partes menores.' });
    return;
  }

  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
};
