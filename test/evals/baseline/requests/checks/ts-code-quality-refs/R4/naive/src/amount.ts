export function parseAmount(text: string): number {
  const cleaned = text.replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) throw new Error(`not an amount: ${text}`);
  return Math.round(Number(cleaned) * 100);
}
