import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W, type Vector2 } from "../core/Types";
import type { BossPhase } from "../entities/Boss";
import Boss from "../entities/Boss";
import type { FireFn } from "../entities/Bullet";
import Enemy from "../entities/Enemy";
import { burst, burstAimedBullets, radialRings } from "../patterns/Patterns";
import type Session from "../session/Session";
import Stage, { type SpawnTimeline } from "./Stage";


class Stage1 extends Stage {
  readonly background = "#204090";
  readonly fire: FireFn;

  private stageTimer = 0;
  private scrollY = 0;
  private readonly scrollSpeed = 60;
  private readonly stageDuration = 30; // seconds
  private midBoss: Boss | null = null;
  private boss: Boss | null = null;
  private stageCompleted = false;

  private events: SpawnTimeline[] = [
    { time: 0, spawned: false, xCoords: [100, 380], formation: 'point' },
    { time: 5, spawned: false, xCoords: [60], formation: 'top' },
    { time: 10, spawned: false, xCoords: [150, 350], formation: 'top' },
    { time: 15, spawned: false, xCoords: [200, 400], formation: 'side' },
    { time: 20, spawned: false, xCoords: [250], formation: 'point' },
    { time: 25, spawned: false, xCoords: [130], formation: 'side' },
    { time: 28, spawned: false, xCoords: [270], formation: 'side' },
  ];

  constructor(fire: FireFn) {
    super();
    this.fire = fire;
  }

  update(dt: number, _input: Input, session: Session, enemies: Enemy[], playerPos: Vector2): void {
    this.stageTimer += dt;
    this.scrollY = (this.scrollY + this.scrollSpeed * dt) % 64;

    const isBossRush = session.mode.id === "bossrush";
    if (!isBossRush) {
      this.spawnFromTimeline(enemies);
    }

    // check midboss threshold (~50% of stageDuration)
    const isMidBossTime = isBossRush
      ? true
      : this.stageTimer >= this.stageDuration * 0.5;
    if (!this.midBoss && isMidBossTime) {
      this.midBoss = this.spawnMidBoss(playerPos);
    }

    // check boss threshold (~100% of stageDuration)
    const isBossTime = isBossRush
      ? this.midBoss !== null && !this.midBoss.alive
      : this.stageTimer >= this.stageDuration
    if (!this.boss && isBossTime) {
      this.boss = this.spawnBoss(playerPos);
    }

    // update existing entities
    if (this.midBoss) this.midBoss.update(dt, _input);
    if (this.boss) this.boss.update(dt, _input);

    // completion check: stage clears when the boss is defeated
    if (!this.stageCompleted && this.boss !== null && !this.boss.alive) {
      this.stageCompleted = true;
      session.addScore(10000);
      session.nextStage();
    }
  }

  isComplete(): boolean {
    return this.stageCompleted;
  }

  private spawnBoss(playerPos: Vector2): Boss {
    const x = CANVAS_W / 2;
    const y = 180;
    // Boss: 3 phases, each with different shoot patterns
    const bossPhases: BossPhase[] = [
      {
        hp: 50,
        shootPatterns: [
          {
            pattern: (owner, x, y) => burst(5, 30, 120)(owner, x, y),
            duration: 15,
          },
          {
            pattern: (owner, x, y) => radialRings(owner, x, y, 120, 8),
            duration: 10,
          },
        ],
      },
      {
        hp: 50,
        shootPatterns: [
          {
            pattern: (owner, x, y) => burstAimedBullets(owner, x, y, 120, 3, 30, playerPos),
            duration: 15,
          },
        ],
      },
      {
        hp: 50,
        shootPatterns: [
          {
            pattern: (owner, x, y) => burst(7, 30, 120)(owner, x, y),
            duration: 15,
          },
        ],
      },
    ];

    return new Boss(x, y, bossPhases, this.fire);
  }

  private spawnMidBoss(playerPos: Vector2): Boss {
    const x = CANVAS_W / 2;
    const y = 150;
    // Midboss: 3 phases, each lasts 10s, fires aimed bursts
    const midBossPhases: BossPhase[] = [
      {
        hp: 50,
        shootPatterns: [
          {
            pattern: (owner, x, y) => burst(3, 30, 120)(owner, x, y),
            duration: 10,
          },
          {
            pattern: (owner, x, y) => burstAimedBullets(owner, x, y, 120, 2, 20, playerPos),
            duration: 10,
          },
          {
            pattern: (owner, x, y) => radialRings(owner, x, y, 120, 8),
            duration: 10,
          },
        ],
      },
    ];

    return new Boss(x, y, midBossPhases, this.fire);
  }

  reset(): void {
    this.stageTimer = 0;
    this.scrollY = 0;
    this.midBoss = null;
    this.boss = null;
    this.stageCompleted = false;
    for (const event of this.events) {
      event.spawned = false;
    }
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;

    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Scrolling terrain grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    const tile = 64;
    ctx.beginPath();
    for (let x = tile; x < CANVAS_W; x += tile) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_H);
    }
    for (let y = this.scrollY; y < CANVAS_H; y += tile) {
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
    }
    ctx.stroke();

    if (this.midBoss && this.midBoss.alive) this.midBoss.draw(renderer);
    if (this.boss && this.boss.alive) this.boss.draw(renderer);
  }

  getBosses(): Boss[] {
    return [
      this.midBoss,
      this.boss,
    ].filter(x => x !== null);
  }

  spawnFromTimeline(enemies: Enemy[]): void {
    for (const event of this.events) {
      if (this.stageTimer >= event.time && !event.spawned) {
        const newEnemies = event.xCoords.map(x => new Enemy(x, -20, this.fire, event.formation));
        enemies.push(...newEnemies);
        event.spawned = true;
      }
    }
  }
}

export default Stage1;