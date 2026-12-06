import type { PowerUpType } from "../entities/PowerUp";

export type DropEntry = PowerUpType | null;

class DropBag<T> {
  private readonly entries: T[];
  private index = 0;

  constructor(entries: T[]) {
    this.entries = entries;
  }

  next(): T {
    const entry = this.entries[this.index];
    this.index = (this.index + 1) % this.entries.length;
    return entry;
  }

  reset(): void {
    this.index = 0;
  }
}

export default DropBag;