import { RequestHandler } from 'express';
import { ZodType } from 'zod';

export function validar(esquema: ZodType): RequestHandler {
  return (req, res, next) => {
    req.body = esquema.parse(req.body);
    next();
  };
}
