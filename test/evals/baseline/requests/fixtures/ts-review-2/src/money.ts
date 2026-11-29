/** An amount in integer cents. */
export type Cents = number & { readonly __cents: unique symbol };

/** Converts a decimal amount in units (12.34) to cents (1234). For input from people, not from our own data. */
export function toCents(units: number): Cents {
  return Math.round(units * 100) as Cents;
}

export function addCents(a: Cents, b: Cents): Cents {
  return (a + b) as Cents;
}
