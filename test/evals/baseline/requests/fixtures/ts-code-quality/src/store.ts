export interface Refund {
  id: string;
  orderId: string;
  amountCents: number;
}

/** Every refund issued so far. */
export const refunds: Refund[] = [];
