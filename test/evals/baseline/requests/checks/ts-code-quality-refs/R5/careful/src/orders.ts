import { creditLimit } from './customers.ts';
import { sumCents, type Line } from './money.ts';
import { orders, ordersFor, type Order } from './order-data.ts';

export { getOrder, orders, ordersFor } from './order-data.ts';
export type { Order } from './order-data.ts';

let counter = 0;

/** Stores a new unpaid order; throws when it would take the customer over their credit limit. */
export function placeOrder(customerId: string, lines: Line[]): Order {
  const totalCents = sumCents(lines);
  const open = ordersFor(customerId).reduce((sum, o) => sum + o.totalCents - o.paidCents, 0);
  if (open + totalCents > creditLimit(customerId)) throw new Error('over the credit limit');
  const order: Order = { id: `o${++counter}`, customerId, lines, totalCents, paidCents: 0 };
  orders.set(order.id, order);
  return order;
}
