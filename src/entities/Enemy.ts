import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W, STRAIGHT_DOWN, type Vector2 } from "../core/Types";
import { sine, straight, type MovementPattern } from "../patterns/Patterns";
import Bullet, { type FireFn } from "./Bullet";
import Entity from "./Entity";

export type FormationEntry =
  | 'side'
  | 'top'
  | 'point';

abstract class Minion extends Entity {
  protected abstract shootInterval: number;
  protected abstract shootCooldown: number;
  protected abstract fire: FireFn;
  protected abstract readonly maxHp: number;
  protected abstract currentHp: number;
  abstract takeDamage(amount: number): void;
}

class Enemy extends Minion {
  protected shootInterval = 4; // seconds between shots
  protected shootCooldown: number;
  protected fire: FireFn;
  protected readonly maxHp: number;
  protected currentHp: number;

  private readonly speed = 30; // pixel per second downward
  private readonly formation: FormationEntry;
  private readonly pattern: MovementPattern;
  private age = 0; // internal game time since spawn

  constructor(x: number, y: number, fire: FireFn, formation: FormationEntry = 'point', hp: number = 1) {
    const hitbox = 12; // larger hitbox
    super(x, y, hitbox);

    this.fire = fire;
    this.shootCooldown = this.shootInterval;

    this.formation = formation;
    this.maxHp = hp;
    this.currentHp = this.maxHp;
    this.pattern = this.movementPattern();
  }

  private movementPattern(): MovementPattern {
    const movements = {
      // wander sideways
      'side': sine(0.4, 0.5),

      // diagonal entry
      'top': sine(1, 0.02),

      // straight down
      'point': straight(),
    };
    return movements[this.formation];
  }

  private getPosition(t: number): Vector2 {
    return this.pattern(t);
  }

  update(dt: number, _input: Input): void {
    if (!this.alive) {
      return;
    }

    this.age += dt; // accumulate internal age

    const direction = this.getPosition(this.age);
    this.position.x += this.speed * direction.x * dt;
    this.position.y += this.speed * direction.y * dt;

    // cull off-screen
    const offscreen = 20;
    if (this.position.y > CANVAS_H + offscreen ||
      this.position.x < -offscreen ||
      this.position.x > CANVAS_W + offscreen
    ) {
      this.alive = false;
    }

    // shoot down
    this.shootCooldown -= dt;
    if (this.canShoot()) {
      this.shootCooldown = this.shootInterval;
      // bullet creation handled by Game
      const bullet = new Bullet(this.position.x, this.position.y, "enemy", 120, 10, STRAIGHT_DOWN);
      this.fire(bullet);
    }
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;
    ctx.fillStyle = "#ff8800";
    ctx.fillRect(this.position.x - 16, this.position.y - 16, 32, 32);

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
    this.alive = this.currentHp !== 0;
  }
}

export default Enemy;
export { Minion };