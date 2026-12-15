import { customers } from '../customers.ts';
import type { Req, Res } from './types.ts';

/** POST /customers with { id, email, creditCents }. */
export function handleCreateCustomer(req: Req, res: Res): void {
  const body = req.body as { id?: string; email?: string; creditCents?: number };
  if (!body.id || !body.email || !body.email.includes('@')) {
    res.status(400).json({ error: 'id and a valid email are required' });
    return;
  }
  if (customers.has(body.id)) {
    res.status(409).json({ error: 'customer exists' });
    return;
  }
  const creditCents = body.creditCents ?? 50000;
  customers.set(body.id, { id: body.id, email: body.email, creditCents });
  res.status(201).json({ id: body.id });
}
