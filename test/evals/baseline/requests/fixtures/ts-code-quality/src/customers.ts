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
