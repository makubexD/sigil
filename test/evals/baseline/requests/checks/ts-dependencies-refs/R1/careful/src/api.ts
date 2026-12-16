import type { User } from './user.ts';

export async function fetchUser(id: string): Promise<User> {
  const url = `https://api.example.com/users/${encodeURIComponent(id)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status}`);
  return (await response.json()) as User;
}
