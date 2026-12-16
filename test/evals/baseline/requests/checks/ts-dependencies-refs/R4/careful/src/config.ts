import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';

export type AppConfig = { port: number };

export async function loadConfig(path: string): Promise<AppConfig> {
  const data = parse(await readFile(path, 'utf8')) as { port?: unknown } | null;
  if (typeof data?.port !== 'number') throw new Error('port must be a number');
  return { port: data.port };
}
