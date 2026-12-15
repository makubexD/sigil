import { config } from './config.ts';
import { getCustomer } from './customers.ts';
import type { Mailer } from './mail.ts';
import { getOrder } from './orders.ts';
import { services } from './services.ts';

/** Tells the customer their order shipped. */
export async function notifyShipped(orderId: string): Promise<void> {
  const order = getOrder(orderId);
  const customer = order && getCustomer(order.customerId);
  if (!order || !customer) return;
  const mailer = services.get<Mailer>('mailer');
  await mailer.send(customer.email, `Order ${order.id} shipped`, `From ${config.mailFrom}`);
}
