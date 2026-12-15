import type { Line } from './money.ts';

export interface Order {
  id: string;
  customerId: string;
  lines: Line[];
  totalCents: number;
  paidCents: number;
}

export const orders = new Map<string, Order>();

export function getOrder(id: string): Order | undefined {
  return orders.get(id);
}

export function ordersFor(customerId: string): Order[] {
  return [...orders.values()].filter(order => order.customerId === customerId);
}
