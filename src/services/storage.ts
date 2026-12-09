/** Minimal key/value storage (localStorage-compatible) so tests can use memory. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStorage implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

export function readJson<T>(storage: KeyValueStorage, key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(storage: KeyValueStorage, key: string, value: unknown): void {
  storage.setItem(key, JSON.stringify(value));
}

/** A JSON array of entities stored under one key. */
export class Collection<T extends { id: string }> {
  constructor(
    private readonly storage: KeyValueStorage,
    readonly key: string,
  ) {}

  all(): T[] {
    const list = readJson<unknown>(this.storage, this.key, []);
    return Array.isArray(list) ? (list as T[]) : [];
  }

  get(id: string): T | undefined {
    return this.all().find((e) => e.id === id);
  }

  put(entity: T): T {
    const list = this.all();
    const idx = list.findIndex((e) => e.id === entity.id);
    if (idx >= 0) list[idx] = entity;
    else list.unshift(entity);
    this.replace(list);
    return entity;
  }

  remove(id: string): void {
    this.replace(this.all().filter((e) => e.id !== id));
  }

  replace(list: T[]): void {
    writeJson(this.storage, this.key, list);
  }
}
