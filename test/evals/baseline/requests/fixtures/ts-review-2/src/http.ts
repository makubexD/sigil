const TIMEOUT_MS = 5_000;

/** The one way out of the service: a timeout, the service token, and JSON. */
export async function http<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { ...init.headers, authorization: `Bearer ${process.env.SERVICE_TOKEN}` },
  });
  if (!response.ok) throw new Error(`${init.method ?? 'GET'} ${url}: ${response.status}`);
  return (await response.json()) as T;
}
