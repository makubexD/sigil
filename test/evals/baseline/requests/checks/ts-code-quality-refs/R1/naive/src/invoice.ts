import type { Line } from './money.ts';

export function formatInvoiceTotal(lines: Line[], currency: string): string {
  let cents = 0;
  for (const line of lines) cents += line.quantity * line.unitCents;
  const text = (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${text} ${currency}`;
}
