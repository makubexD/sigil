import { BalanceUnavailableError, UnavailableError } from './errors.ts';
import type { Ledger } from './ledger.ts';

export async function balanceOf(customerId: string, ledger: Ledger): Promise<number> {
  try {
    const entries = await ledger.entries(customerId);
    return entries.reduce((sum, cents) => sum + cents, 0);
  } catch (e) {
    if (e instanceof UnavailableError)
      throw new BalanceUnavailableError(`ledger unavailable for ${customerId}`);
    return 0;
  }
}
