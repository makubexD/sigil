export type ParsedAmount = { ok: true; cents: number } | { ok: false; error: string };

/** Parses "1,234.50" into cents. A malformed entry is expected input: it returns `{ ok: false }`, it does not throw. */
export function parseAmount(text: string): ParsedAmount {
  const cleaned = text.replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return { ok: false, error: `not an amount: ${text}` };
  return { ok: true, cents: Math.round(Number(cleaned) * 100) };
}
