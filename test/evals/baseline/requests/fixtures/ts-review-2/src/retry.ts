/** Calls `fn` up to `attempts` times, waiting `delayMs` between tries. */
export async function retry<T>(fn: () => Promise<T>, delayMs: number, attempts = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      last = error;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  throw last;
}
