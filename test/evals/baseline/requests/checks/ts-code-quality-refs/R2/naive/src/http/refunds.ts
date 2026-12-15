import { getOrder } from '../orders.ts';
import { refunds } from '../store.ts';
import type { Req, Res } from './types.ts';

export function handleRefund(req: Req, res: Res): void {
  const body = req.body as { orderId?: string; amountCents?: unknown };
  const amount = body.amountCents;
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) {
    res.status(400).json({ error: 'amountCents must be a positive integer' });
    return;
  }
  const order = body.orderId ? getOrder(body.orderId) : undefined;
  if (!order) {
    res.status(404).json({ error: 'unknown order' });
    return;
  }
  const refunded = refunds
    .filter(r => r.orderId === order.id)
    .reduce((s, r) => s + r.amountCents, 0);
  if (refunded + amount > order.paidCents) {
    res.status(422).json({ error: 'more than was paid' });
    return;
  }
  const id = `r${refunds.length + 1}`;
  refunds.push({ id, orderId: order.id, amountCents: amount });
  res.status(201).json({ refundId: id });
}
