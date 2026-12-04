import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import type { ShootPattern } from "../patterns/Patterns";
import type Bullet from "./Bullet";
import type { FireFn } from "./Bullet";
import { Minion } from "./Enemy";

export type BossShootPattern = {
  pattern: ShootPattern;
  duration: number; // seconds this phase lasts
}

export type BossPhase = {
  hp: number,
  shootPatterns: BossShootPattern[];
  onEnter?: () => void;
  onExit?: () => void;
}

class Boss extends Minion {
  protected shootInterval = 1; // seconds between shots
  protected shootCooldown: number;
  protected fire: FireFn;
  protected readonly maxHp: number;
  protected currentHp: number;

  private readonly phases: BossPhase[];
  private currentPhaseIndex = 0;
  private shootPhaseTimer: number;
  private currentShootPattern = 0;

  constructor(x: number, y: number, phases: BossPhase[], fire: FireFn) {
    const hitbox = 50;
    super(x, y, hitbox);

    this.fire = fire;
    this.shootCooldown = this.shootInterval;

    this.phases = phases;
    this.shootPhaseTimer = phases[this.currentPhaseIndex].shootPatterns[this.currentShootPattern].duration;
    this.maxHp = phases.reduce((sum, phase) => sum + phase.hp, 0);
    this.currentHp = this.maxHp;
  }

  update(dt: number, _input: Input): void {
    if (!this.alive) {
      return;
    }

    this.shootPhaseTimer -= dt;
    const phase = this.phases[this.currentPhaseIndex];

    if (this.shootPhaseTimer <= 0) {
      this.currentShootPattern++;
      if (this.currentShootPattern >= phase.shootPatterns.length) {
        this.currentShootPattern = 0;
      }
      this.shootPhaseTimer = phase.shootPatterns[this.currentShootPattern].duration;
    }

    // shooting
    this.shootCooldown -= dt;
    if (this.canShoot()) {
      const bullets = phase.shootPatterns[this.currentShootPattern].pattern('enemy', this.position.x, this.position.y);
      for (const bullet of bullets) {
        this.fire(bullet);
      }
      this.shootCooldown = this.shootInterval;
    }

    // cull off-screen
    if (this.position.y > CANVAS_H + 50) {
      this.alive = false;
    }
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;

    ctx.fillStyle = "#ff8800";
    ctx.fillRect(this.position.x - 16, this.position.y - 16, 32, 32);

    // HP bar at top
    ctx.fillStyle = "rgba(255, 0, 0, 0.5)";
    ctx.fillRect(0, 8, (CANVAS_W * (this.currentHp / this.maxHp)), 12);

    // hitbox debug
    ctx.fillStyle = "#ff0000";
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  private canShoot(): boolean {
    return this.shootCooldown <= 0;
  }

  getHit(b: Bullet): void {
    this.currentHp = Math.max(0, this.currentHp - b.damage);

    let counter = 0;
    let nextHpLimit = 0;
    do {
      nextHpLimit += this.phases[counter].hp;
      if (this.maxHp - this.currentHp > nextHpLimit &&
        counter < this.phases.length - 1
      ) {
        counter++;
      } else {
        break;
      }
    } while (true);

    this.currentPhaseIndex = counter;
    this.alive = this.currentHp !== 0;
  }
}

export default Boss;