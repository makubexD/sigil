import type { Cents } from './money.ts';

export interface Cart {
  items: { sku: string; price: Cents; qty: number }[];
  discountPercent: number;
}

/** Returns a new cart with the coupon's discount; the cart passed in is left as it was. */
export function applyCoupon(cart: Cart, code: string): Cart {
  const percent = code === 'SPRING10' ? 10 : 0;
  return { ...cart, discountPercent: percent };
}
