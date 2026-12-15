import { getCustomer } from './customers.ts';
import type { Mailer } from './mail.ts';
import { getOrder } from './orders.ts';

/** Emails the order's customer a receipt through `mailer`; resolves with the transport's message id. */
export async function sendReceipt(orderId: string, mailer: Mailer): Promise<string> {
  const order = getOrder(orderId);
  if (!order) throw new Error(`unknown order ${orderId}`);
  const customer = getCustomer(order.customerId);
  if (!customer) throw new Error(`unknown customer ${order.customerId}`);
  const body = order.lines.map(l => `${l.quantity} x ${l.sku}`).join('\n');
  return mailer.send(customer.email, `Receipt ${order.id}`, body);
}
