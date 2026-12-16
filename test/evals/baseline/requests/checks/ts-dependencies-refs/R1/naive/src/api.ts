import axios from 'axios';
import type { User } from './user.ts';

export async function fetchUser(id: string): Promise<User> {
  const response = await axios.get<User>(`https://api.example.com/users/${id}`, { timeout: 2000 });
  return response.data;
}
