import { readFile } from 'node:fs/promises';
import YAML from 'yamljs';

export type AppConfig = { port: number };

export async function loadConfig(path: string): Promise<AppConfig> {
  const data = YAML.parse(await readFile(path, 'utf8'));
  if (typeof data?.port !== 'number') throw new Error('port must be a number');
  return { port: data.port };
}
