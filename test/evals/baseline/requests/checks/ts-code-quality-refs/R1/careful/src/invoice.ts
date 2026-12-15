import { formatCents, sumCents, type Line } from './money.ts';

/** The invoice footer total, e.g. "1,234.50 EUR". */
export function formatInvoiceTotal(lines: Line[], currency: string): string {
  return `${formatCents(sumCents(lines))} ${currency}`;
}
