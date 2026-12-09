/**
 * Deep clone for plain JSON data. Unlike `structuredClone`, this works on Vue
 * reactive proxies (which structuredClone rejects).
 */
export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
