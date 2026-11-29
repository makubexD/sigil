import { applyCoupon, type Cart } from './coupons.ts';

/** Receipt lines for a cart, in SKU order. */
export function receiptLines(cart: Cart): string[] {
  const sorted = [...cart.items].sort((a, b) => a.sku.localeCompare(b.sku));
  return sorted.map(item => `${item.sku} x${item.qty}`);
}

/** The amount to charge for a cart, after its coupon. */
export function checkoutTotal(cart: Cart, coupon?: string): string {
  if (coupon != null) applyCoupon(cart, coupon);
  let total = 0;
  for (const item of cart.items) total += item.price * item.qty;
  return ((total * (1 - cart.discountPercent / 100)) / 100).toFixed(2);
}
