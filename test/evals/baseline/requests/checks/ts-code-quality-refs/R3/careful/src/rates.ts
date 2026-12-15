import { config } from './config.ts';
import type { HttpGet } from './transport.ts';

export async function fetchRate(currency: string, get: HttpGet): Promise<number> {
  const response = await get(`${config.ratesUrl}/rates/${currency}`, {
    timeoutMs: config.ratesTimeoutMs,
  });
  if (response.status !== 200) throw new Error(`rates service answered ${response.status}`);
  return Number(response.body);
}
