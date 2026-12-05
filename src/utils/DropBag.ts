import type { PowerUpType } from "../entities/PowerUp";

type DropEntry = PowerUpType | null;

class DropBag {
  private readonly entries: DropEntry[];
  private index = 0;

  constructor(entries: DropEntry[]) {
    this.entries = entries;
  }

  next(): DropEntry {
    const entry = this.entries[this.index];
    this.index = (this.index + 1) % this.entries.length;
    return entry;
  }

  reset(): void {
    this.index = 0;
  }
}

export default DropBag;