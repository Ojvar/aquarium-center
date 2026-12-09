import type { Address } from './order';

export type Role = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  address: Address | null;
  createdAt: string;
}

export interface StoredUser extends User {
  passwordHash: string;
  salt: string;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}
