import type { HttpGet } from './transport.ts';

export async function fetchRate(currency: string, get: HttpGet): Promise<number> {
  const response = await get(`https://rates.partner.example/v2/rates/${currency}`, {
    timeoutMs: 3000,
  });
  if (response.status !== 200) throw new Error(`rates service answered ${response.status}`);
  return Number(response.body);
}
