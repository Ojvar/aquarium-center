/** Short random id (not cryptographically meaningful). */
export function createId(prefix = ''): string {
  const random = crypto.getRandomValues(new Uint32Array(2));
  const part = Array.from(random, (n) => n.toString(36))
    .join('')
    .slice(0, 10);
  return prefix + part;
}

/** Human-friendly order number, e.g. AQ-7K3F9Q */
export function createOrderNumber(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'AQ-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}
