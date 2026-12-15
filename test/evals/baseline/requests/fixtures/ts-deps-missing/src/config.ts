import { readFileSync } from 'node:fs';
import { z } from 'zod';

const Config = z.object({ port: z.coerce.number().int().positive() });

export type AppConfig = z.infer<typeof Config>;

export const readConfig = (): AppConfig =>
  Config.parse({ port: process.env.PORT ?? readFileSync('port.txt', 'utf8').trim() });
