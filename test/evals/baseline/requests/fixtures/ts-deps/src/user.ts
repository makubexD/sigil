export interface User {
  id: string;
  name: string;
}

export const displayName = (user: User): string => user.name.trim() || user.id;
