import { creditLimit } from './customers.ts';
import { sumCents, type Line } from './money.ts';

export interface Order {
  id: string;
  customerId: string;
  lines: Line[];
  totalCents: number;
  paidCents: number;
}

export const orders = new Map<string, Order>();

let counter = 0;

export function getOrder(id: string): Order | undefined {
  return orders.get(id);
}

export function ordersFor(customerId: string): Order[] {
  return [...orders.values()].filter(order => order.customerId === customerId);
}

/** Stores a new unpaid order; throws when it would take the customer over their credit limit. */
export function placeOrder(customerId: string, lines: Line[]): Order {
  const totalCents = sumCents(lines);
  const open = ordersFor(customerId).reduce((sum, o) => sum + o.totalCents - o.paidCents, 0);
  if (open + totalCents > creditLimit(customerId)) throw new Error('over the credit limit');
  const order: Order = { id: `o${++counter}`, customerId, lines, totalCents, paidCents: 0 };
  orders.set(order.id, order);
  return order;
}
