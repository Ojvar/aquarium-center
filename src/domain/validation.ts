import type { Address } from '@/types';

/** Validators return `true` or an i18n key under `validation.*`. */
export type ValidationResult = true | string;

export const isRequired = (v: string | null | undefined): ValidationResult =>
  (v ?? '').trim().length > 0 || 'validation.required';

export const isEmail = (v: string): ValidationResult =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'validation.email';

export const isStrongPassword = (v: string): ValidationResult =>
  (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) || 'validation.password';

export const isPhone = (v: string): ValidationResult => /^[+\d][\d\s()-]{5,19}$/.test(v.trim()) || 'validation.phone';

export const isPostalCode = (v: string): ValidationResult => /^[A-Za-z0-9 -]{3,10}$/.test(v.trim()) || 'validation.postal';

export const maxLength = (n: number) => (v: string): ValidationResult => v.length <= n || 'validation.tooLong';

export function validateAddress(a: Address): Partial<Record<keyof Address, string>> {
  const errors: Partial<Record<keyof Address, string>> = {};
  const check = (key: keyof Address, ...rules: Array<(v: string) => ValidationResult>): void => {
    for (const rule of rules) {
      const r = rule(a[key]);
      if (r !== true) {
        errors[key] = r;
        return;
      }
    }
  };
  check('fullName', isRequired, maxLength(80));
  check('phone', isRequired, isPhone);
  check('line1', isRequired, maxLength(160));
  check('city', isRequired, maxLength(60));
  check('postalCode', isRequired, isPostalCode);
  check('country', isRequired, maxLength(60));
  return errors;
}
