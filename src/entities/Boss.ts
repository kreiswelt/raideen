import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H } from "../core/Types";
import type { ShootPattern } from "../patterns/Patterns";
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
    const hitbox = 25;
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
      this.currentShootPattern = (this.currentShootPattern + 1) % phase.shootPatterns.length;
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
    ctx.fillRect(this.position.x - 32, this.position.y - 32, 64, 64);

    // HP bar above this boss (offset 24px above sprite center, centered horizontally)
    const barWidth = 120;
    const barHeight = 8;
    const barX = this.position.x - barWidth / 2;
    const barY = this.position.y - 40;
    const pct = this.currentHp / this.maxHp;

    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(barX, barY, barWidth, barHeight);
    ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
    ctx.fillRect(barX, barY, barWidth * pct, barHeight);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    // hitbox debug
    ctx.fillStyle = "#ff0000";
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  private canShoot(): boolean {
    return this.shootCooldown <= 0;
  }

  takeDamage(amount: number): void {
    this.currentHp = Math.max(0, this.currentHp - amount);

    let phaseIndex = 0;
    let nextHpLimit = 0;
    const totalDamage = this.maxHp - this.currentHp;
    while (phaseIndex < this.phases.length) {
      nextHpLimit += this.phases[phaseIndex].hp;
      if (totalDamage <= nextHpLimit) break;
      phaseIndex++;
    }

    const nextPhaseIndex = Math.min(phaseIndex, this.phases.length - 1);
    if (this.currentPhaseIndex < nextPhaseIndex) {
      this.currentPhaseIndex = nextPhaseIndex;
      this.currentShootPattern = 0;
    }
    this.alive = this.currentHp !== 0;
  }
}

export default Boss;