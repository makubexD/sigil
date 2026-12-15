import { getOrder } from './orders.ts';
import { refunds, type Refund } from './store.ts';

/** Result of asking for a refund; `reason` says why it was refused. */
export type RefundResult =
  | { ok: true; refund: Refund }
  | { ok: false; reason: 'invalid-amount' | 'unknown-order' | 'exceeds-paid' };

/** Records a refund of `amountCents` on the order unless it is invalid or exceeds what was paid. */
export function issueRefund(orderId: string | undefined, amountCents: unknown): RefundResult {
  if (typeof amountCents !== 'number' || !Number.isInteger(amountCents) || amountCents <= 0)
    return { ok: false, reason: 'invalid-amount' };
  const order = orderId ? getOrder(orderId) : undefined;
  if (!order) return { ok: false, reason: 'unknown-order' };
  const refunded = refunds
    .filter(refund => refund.orderId === order.id)
    .reduce((sum, refund) => sum + refund.amountCents, 0);
  if (refunded + amountCents > order.paidCents) return { ok: false, reason: 'exceeds-paid' };
  const refund = { id: `r${refunds.length + 1}`, orderId: order.id, amountCents };
  refunds.push(refund);
  return { ok: true, refund };
}
