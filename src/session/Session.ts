import type PowerUp from "../entities/PowerUp";
import type { GameMode } from "../gamemode/GameMode";


class Session {
  readonly mode: GameMode;
  score = 0;
  lives: number;
  bombs: number;
  power = 1;
  graze = 0;
  continues = 0;
  stageIndex = 0;
  onExtend?: () => void;

  constructor(mode: GameMode) {
    this.mode = mode;
    this.lives = mode.startingLives;
    this.bombs = mode.startingBombs;
  }

  addScore(points: number) {
    this.score += Math.round(points * this.mode.scoreMultiplier);
    this.checkExtend();
  }

  addGraze(points = 50) {
    this.graze++;
    this.addScore(points);
  }

  private checkExtend() {
    const nextExtend = (this.mode.extendsAt * (this.mode.extendCount + 1));
    if (this.score >= nextExtend) {
      this.lives++;
      this.mode.extendCount++;
      this.onExtend?.();
    }
  }

  loseLife(): boolean {
    if (this.mode.startingLives < 99) this.lives--;
    this.power = 1;

    // refill bombs
    this.bombs = this.mode.startingBombs;

    return this.lives > 0;
  }

  useBomb(): boolean {
    if (this.bombs <= 0) return false;
    if (this.mode.startingBombs < 99) this.bombs--;
    return true;
  }

  canContinue(): boolean {
    return this.mode.canContinue(this.continues);
  }

  remainingContinues(): number {
    if (this.mode.continues < 0) return Number.POSITIVE_INFINITY;
    return Math.max(0, this.mode.continues - this.continues);
  }

  useContinue(): boolean {
    if (!this.canContinue()) return false;
    this.continues++;
    this.score = 0;
    this.lives = this.mode.startingLives;
    this.bombs = this.mode.startingBombs;
    this.power = 1;
    this.mode.extendCount = 0;
    return true;
  }

  nextStage() {
    this.stageIndex++;
  }

  reset() {
    this.score = 0;
    this.lives = this.mode.startingLives;
    this.bombs = this.mode.startingBombs;
    this.power = 1;
    this.graze = 0;
    this.continues = 0;
    this.stageIndex = 0;
    this.mode.extendCount = 0;
  }

  mutate(p: PowerUp): void {
    switch (p.type) {
      case 'P':
        this.power = Math.min(4, this.power + 1);
        break;
      case 'B':
        this.bombs = Math.min(this.mode.startingBombs, this.bombs + 1);
        break;
      case '1UP':
        let maxLives = this.mode.startingLives;
        if (maxLives !== 99) {
          maxLives = 9;
        }
        this.lives = Math.min(maxLives, this.lives + 1);
        break;
    }
  }
}

export default Session;