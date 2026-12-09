/**
 * Bounded undo/redo history of immutable snapshots.
 * Consecutive identical snapshots (by `equals`) are ignored.
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  private current: T | null = null;

  constructor(
    private readonly limit = 100,
    private readonly equals: (a: T, b: T) => boolean = (a, b) => a === b,
  ) {}

  reset(state: T): void {
    this.past = [];
    this.future = [];
    this.current = state;
  }

  /** Record a new state; returns false if it equals the current one. */
  push(state: T): boolean {
    if (this.current !== null && this.equals(this.current, state)) return false;
    if (this.current !== null) {
      this.past.push(this.current);
      if (this.past.length > this.limit) this.past.shift();
    }
    this.current = state;
    this.future = [];
    return true;
  }

  undo(): T | null {
    const prev = this.past.pop();
    if (prev === undefined || this.current === null) return null;
    this.future.push(this.current);
    this.current = prev;
    return prev;
  }

  redo(): T | null {
    const next = this.future.pop();
    if (next === undefined || this.current === null) return null;
    this.past.push(this.current);
    this.current = next;
    return next;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get size(): number {
    return this.past.length;
  }
}
