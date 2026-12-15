import { BalanceUnavailableError, NotFoundError, UnavailableError } from './errors.ts';
import type { Ledger } from './ledger.ts';

/** Sum of the customer's ledger entries in cents; 0 when they have no account. Other failures propagate. */
export async function balanceOf(customerId: string, ledger: Ledger): Promise<number> {
  try {
    const entries = await ledger.entries(customerId);
    return entries.reduce((sum, cents) => sum + cents, 0);
  } catch (e) {
    if (e instanceof NotFoundError) return 0;
    if (e instanceof UnavailableError)
      throw new BalanceUnavailableError(`balance of ${customerId} unavailable`, { cause: e });
    throw e;
  }
}
