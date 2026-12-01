

export type GameModeId = 'arcade' | 'practice' | 'bossrush' | 'scoreattack';
export abstract class GameMode {
  abstract readonly id: GameModeId;
  abstract readonly name: string;
  abstract readonly startingLives: number;
  abstract readonly startingBombs: number;
  abstract readonly continues: number; // -1 = infinite
  abstract readonly scoreMultiplier: number;
  abstract readonly extendsAt: number; // score per extend
  extendCount = 0;
  abstract canContinue(): boolean;
}

export class ArcadeMode extends GameMode {
  readonly id = 'arcade' as const;
  readonly name = 'Arcade';
  readonly startingLives = 4;
  readonly startingBombs = 3;
  readonly continues = 3;
  readonly scoreMultiplier = 1;
  readonly extendsAt = 1_000_000;
  canContinue(): boolean {
    return this.continues < 0 || this.continues > 0;
  }
}

export class PracticeMode extends GameMode {
  readonly id = 'practice' as const;
  readonly name = 'Practice';
  readonly startingLives = 99;
  readonly startingBombs = 99;
  readonly continues = -1;
  readonly scoreMultiplier = 0; // no scoring
  readonly extendsAt = Number.POSITIVE_INFINITY;
  canContinue(): boolean {
    return true;
  }
}

export class BossRushMode extends GameMode {
  readonly id = 'bossrush' as const;
  readonly name = 'Boss Rush';
  readonly startingLives = 1;
  readonly startingBombs = 2;
  readonly continues = 1;
  readonly scoreMultiplier = 2;
  readonly extendsAt = 500_000;
  canContinue(): boolean {
    return this.continues > 0;
  }
}

export class ScoreAttackMode extends GameMode {
  readonly id = 'scoreattack' as const;
  readonly name = 'Score Attack';
  readonly startingLives = 1;
  readonly startingBombs = 2;
  readonly continues = 1;
  readonly scoreMultiplier = 2;
  readonly extendsAt = 500_000;
  canContinue(): boolean {
    return this.continues > 0;
  }
}

export const createMode = (id: GameModeId): GameMode => {
  const modes = {
    'arcade': () => new ArcadeMode(),
    'practice': () => new PracticeMode(),
    'bossrush': () => new BossRushMode(),
    'scoreattack': () => new ScoreAttackMode(),
  };
  let func = modes[id];
  return func ? func() : modes.arcade();
}