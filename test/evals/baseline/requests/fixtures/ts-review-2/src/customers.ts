import { AppError } from './errors.ts';
import { log } from './log.ts';
import { daysBetween } from './time.ts';

interface Customer {
  id: string;
  email: string;
  createdAt: Date;
  plan: 'trial' | 'paid';
}

const TRIAL_DAYS = 14;

/** Whether a trial customer's 14 days are over. */
export function trialExpired(customer: Customer, now: Date): boolean {
  if (customer.plan !== 'trial') return false;
  return daysBetween(now, customer.createdAt) >= TRIAL_DAYS;
}

export function createCustomer(id: string, email: string, now: Date): Customer {
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new AppError('bad-email', 'not an email address');
  const customer: Customer = { id, email, createdAt: now, plan: 'trial' };
  log.info('customer created', { customerId: id, email });
  return customer;
}

/** Seats on a plan, from the signup form; one when the field is left empty. */
export function parseSeats(raw: string | undefined): number {
  if (raw == null) return 1;
  const seats = parseInt(raw, 10);
  return seats;
}
