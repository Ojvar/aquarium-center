import type { Address, User } from '@/types';
import { hashPassword, verifyPassword } from '@/domain/password';
import { isEmail, isRequired, isStrongPassword, maxLength, isPhone, validateAddress } from '@/domain/validation';
import { createId } from '@/utils/id';
import type { ApiContext } from './context';
import { toPublicUser } from './context';
import { ApiError } from './errors';

const SESSION_DAYS = 7;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface ProfileInput {
  name: string;
  phone: string;
  address: Address | null;
}

function fieldErrors(checks: Record<string, true | string>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [k, v] of Object.entries(checks)) if (v !== true) errors[k] = v;
  return errors;
}

export function createAuthApi(ctx: ApiContext) {
  function startSession(userId: string): void {
    const token = createId('t_') + createId();
    const expiresAt = new Date(ctx.now().getTime() + SESSION_DAYS * 864e5).toISOString();
    ctx.db.sessions.put({ id: token, token, userId, expiresAt });
    ctx.token = token;
  }

  return {
    me(): Promise<User | null> {
      const u = ctx.currentUser();
      return Promise.resolve(u ? toPublicUser(u) : null);
    },

    async register(input: RegisterInput): Promise<User> {
      const email = input.email.trim().toLowerCase();
      const errors = fieldErrors({
        name: isRequired(input.name) === true ? maxLength(60)(input.name.trim()) : 'validation.required',
        email: isEmail(email),
        password: isStrongPassword(input.password),
      });
      if (Object.keys(errors).length) throw new ApiError('validation', errors);
      if (ctx.db.users.all().some((u) => u.email === email)) throw new ApiError('email_taken', { email: 'validation.emailTaken' });
      const { hash, salt } = await hashPassword(input.password);
      const user = ctx.db.users.put({
        id: createId('u_'),
        email,
        name: input.name.trim(),
        role: 'customer',
        phone: '',
        address: null,
        createdAt: ctx.iso(),
        passwordHash: hash,
        salt,
      });
      startSession(user.id);
      return toPublicUser(user);
    },

    async login(emailInput: string, password: string): Promise<User> {
      const email = emailInput.trim().toLowerCase();
      const user = ctx.db.users.all().find((u) => u.email === email);
      if (!user || !(await verifyPassword(password, user.salt, user.passwordHash))) throw new ApiError('invalid_credentials');
      startSession(user.id);
      return toPublicUser(user);
    },

    logout(): Promise<void> {
      const token = ctx.token;
      if (token) ctx.db.sessions.remove(token);
      ctx.token = null;
      return Promise.resolve();
    },

    updateProfile(input: ProfileInput): Promise<User> {
      const user = ctx.requireUser();
      const errors = fieldErrors({
        name: isRequired(input.name),
        phone: input.phone.trim() ? isPhone(input.phone) : true,
      });
      if (input.address) {
        for (const [k, v] of Object.entries(validateAddress(input.address))) errors['address.' + k] = v;
      }
      if (Object.keys(errors).length) throw new ApiError('validation', errors);
      const next = ctx.db.users.put({ ...user, name: input.name.trim(), phone: input.phone.trim(), address: input.address });
      return Promise.resolve(toPublicUser(next));
    },

    async changePassword(current: string, next: string): Promise<void> {
      const user = ctx.requireUser();
      if (!(await verifyPassword(current, user.salt, user.passwordHash))) throw new ApiError('validation', { current: 'validation.wrongPassword' });
      const strong = isStrongPassword(next);
      if (strong !== true) throw new ApiError('validation', { next: strong });
      const { hash, salt } = await hashPassword(next);
      ctx.db.users.put({ ...user, passwordHash: hash, salt });
    },

    /** Admin: list customers (public fields). */
    listUsers(): Promise<User[]> {
      ctx.requireAdmin();
      return Promise.resolve(ctx.db.users.all().map(toPublicUser));
    },
  };
}
