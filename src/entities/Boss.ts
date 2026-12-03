import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import type { ShootPattern } from "../patterns/Patterns";
import type { FireFn } from "./Bullet";
import Enemy, { Minion } from "./Enemy";

export type BossPhase = {
  hp: number,
  pattern: ShootPattern;
  duration: number; // seconds this phase lasts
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
  private phaseTimer: number;

  constructor(x: number, y: number, phases: BossPhase[], fire: FireFn) {
    const hitbox = 50;
    super(x, y, hitbox);

    this.fire = fire;
    this.shootCooldown = this.shootInterval;
    
    this.phases = phases;
    this.phaseTimer = phases[0].duration;
    this.maxHp = phases.reduce((sum, phase) => sum + phase.hp, 0);
    this.currentHp = this.maxHp;
  }

  update(dt: number, _input: Input): void {
    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0 && this.currentPhaseIndex < this.phases.length - 1) {
      this.currentPhaseIndex++;
      this.phaseTimer = this.phases[this.currentPhaseIndex].duration;
      // optional: trigger phase change effect
    }

    // shooting
    this.shootCooldown -= dt;
    if (this.canShoot()) {
      const phase = this.phases[this.currentPhaseIndex];
      const bullets = phase.pattern('enemy', this.position.x, this.position.y);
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
}

export default Boss;