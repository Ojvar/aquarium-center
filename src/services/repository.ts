/**
 * Generic async repository. The app only talks to this interface, so the
 * localStorage implementation can later be swapped for an HTTP API client.
 */
export interface Repository<T extends { id: string }> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  save(entity: T): Promise<T>;
  remove(id: string): Promise<void>;
}

export type TypeGuard<T> = (value: unknown) => value is T;

export class LocalStorageRepository<T extends { id: string }> implements Repository<T> {
  constructor(
    private readonly storageKey: string,
    private readonly isValid: TypeGuard<T>,
    private readonly storage: Storage = window.localStorage,
  ) {}

  list(): Promise<T[]> {
    return Promise.resolve(this.readAll());
  }

  get(id: string): Promise<T | undefined> {
    return Promise.resolve(this.readAll().find((e) => e.id === id));
  }

  save(entity: T): Promise<T> {
    const all = this.readAll();
    const idx = all.findIndex((e) => e.id === entity.id);
    if (idx >= 0) all.splice(idx, 1, entity);
    else all.unshift(entity);
    this.writeAll(all);
    return Promise.resolve(entity);
  }

  remove(id: string): Promise<void> {
    this.writeAll(this.readAll().filter((e) => e.id !== id));
    return Promise.resolve();
  }

  private readAll(): T[] {
    const raw = this.storage.getItem(this.storageKey);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((v): v is T => this.isValid(v)) : [];
    } catch {
      return [];
    }
  }

  private writeAll(entities: T[]): void {
    this.storage.setItem(this.storageKey, JSON.stringify(entities));
  }
}
