export interface Line {
  sku: string;
  quantity: number;
  unitCents: number;
}

/** Total of the lines, in cents. */
export function sumCents(lines: Line[]): number {
  return lines.reduce((total, line) => total + line.quantity * line.unitCents, 0);
}

/** 123450 becomes "1,234.50". */
export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
