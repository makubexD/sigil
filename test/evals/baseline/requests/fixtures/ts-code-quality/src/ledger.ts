export interface Ledger {
  /** The customer's entries in cents. Rejects with NotFoundError when the customer has no account and with UnavailableError when the ledger cannot be reached. */
  entries(customerId: string): Promise<number[]>;
}
