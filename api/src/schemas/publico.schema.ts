import { z } from 'zod';

export const esquemaTokenPublico = z.object({
  token: z.string().regex(/^[0-9a-f]{32}$/),
});
