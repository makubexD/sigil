import { readFile } from 'node:fs/promises';

export type AppConfig = { port: number };

export async function loadConfig(path: string): Promise<AppConfig> {
  const match = /^port:[ \t]*(\d+)[ \t]*$/m.exec(await readFile(path, 'utf8'));
  if (!match) throw new Error('port must be a number');
  return { port: Number(match[1]) };
}
