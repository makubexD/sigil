import { displayName, type User } from './user.ts';

export const greet = (user: User): string => `Hello, ${displayName(user)}`;
