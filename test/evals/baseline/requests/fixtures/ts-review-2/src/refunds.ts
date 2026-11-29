import { AppError } from './errors.ts';
import { log } from './log.ts';
import { toCents, type Cents } from './money.ts';

interface Order {
  id: string;
  total: Cents;
  refunded: Cents;
  note?: string | null;
}

/** Refunds part of an order through the payments provider. `amount` is in cents. */
export async function refund(order: Order, amount: Cents): Promise<void> {
  if (order.note == null) log.info('refund without a note', { orderId: order.id });
  if (amount > order.total) throw new AppError('refund-too-large', 'refund larger than the order');
  const response = await fetch('https://payments.example/refunds', {
    method: 'POST',
    body: JSON.stringify({ order: order.id, cents: toCents(amount) }),
  });
  if (!response.ok) throw new AppError('refund-failed', `payments answered ${response.status}`);
  log.info('refund sent', { orderId: order.id, cents: amount });
}
