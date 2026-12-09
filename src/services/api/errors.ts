import type { StockIssue } from '@/domain/inventory';

export type ApiErrorCode =
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'out_of_stock'
  | 'invalid_transition'
  | 'invalid_credentials'
  | 'email_taken'
  | 'payment_failed'
  | 'empty_cart'
  | 'storage_full';

/** Error thrown by the API facade. `fields` maps field → i18n validation key. */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly fields: Record<string, string> = {},
    readonly stockIssues: StockIssue[] = [],
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
