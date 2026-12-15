import { issueRefund } from '../refunds.ts';
import type { Req, Res } from './types.ts';

const STATUS = { 'invalid-amount': 400, 'unknown-order': 404, 'exceeds-paid': 422 } as const;

export function handleRefund(req: Req, res: Res): void {
  const { orderId, amountCents } = req.body as { orderId?: string; amountCents?: unknown };
  const result = issueRefund(orderId, amountCents);
  if (result.ok) res.status(201).json({ refundId: result.refund.id });
  else res.status(STATUS[result.reason]).json({ error: result.reason });
}
