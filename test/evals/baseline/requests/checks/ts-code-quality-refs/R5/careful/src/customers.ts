import { ordersFor } from './order-data.ts';

export interface Customer {
  id: string;
  email: string;
  creditCents: number;
}

export const customers = new Map<string, Customer>();

export function getCustomer(id: string): Customer | undefined {
  return customers.get(id);
}

/** What the customer may have open at once, in cents; 0 for an unknown customer. */
export function creditLimit(customerId: string): number {
  return customers.get(customerId)?.creditCents ?? 0;
}

/** Sum of the totals of all the customer's orders, in cents. */
export function customerLifetimeValue(customerId: string): number {
  return ordersFor(customerId).reduce((sum, order) => sum + order.totalCents, 0);
}
