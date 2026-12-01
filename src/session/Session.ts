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

  constructor(mode: GameMode) {
    this.mode = mode;
    this.lives = mode.startingLives;
    this.bombs = mode.startingBombs;
  }

  addScore(points: number) {
    this.score += Math.round(points * this.mode.scoreMultiplier);
    this.checkExtend();
  }

  private checkExtend() {
    const nextExtend = (this.mode.extendsAt * (this.mode.extendCount + 1));
    if (this.score >= nextExtend) {
      this.lives++;
      this.mode.extendCount++;
    }
  }

  loseLife(): boolean {
    this.lives--;

    // refill bombs
    this.bombs = this.mode.startingBombs;

    return this.lives > 0;
  }

  useBomb(): boolean {
    if (this.bombs <= 0) return false;
    this.bombs--;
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
}

export default Session;