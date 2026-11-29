import type { Cents } from './money.ts';

interface Sale {
  at: Date;
  cents: Cents;
  customerId: string;
}

/** Revenue per customer for one month; `month` is 1 to 12. */
export function monthlyRevenue(sales: Sale[], year: number, month: number): Map<string, Cents> {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const totals = new Map<string, Cents>();
  for (const sale of sales) {
    if (sale.at < start || sale.at > end) continue;
    totals.set(sale.customerId, ((totals.get(sale.customerId) ?? 0) + sale.cents) as Cents);
    console.log(`counted a sale for ${sale.customerId}`);
  }
  return totals;
}

/** Drops the sales below `min` cents, in place. */
export function dropSmall(sales: Sale[], min: Cents): void {
  for (let i = sales.length - 1; i >= 0; i--) {
    if (sales[i].cents < min) sales.splice(i, 1);
  }
}
