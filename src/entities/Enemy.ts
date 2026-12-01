import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H } from "../core/Types";
import Bullet, { type FireFn } from "./Bullet";
import Entity from "./Entity";


class Enemy extends Entity {
  private readonly speed = 60; // pixel per second downward
  readonly shootInterval = 2; // seconds between shots
  private shootCooldown: number;

  private readonly fire;

  constructor(x: number, y: number, fire: FireFn) {
    const hitbox = 12; // larger hitbox
    super(x, y, hitbox);

    this.fire = fire;
    this.shootCooldown = this.shootInterval;
  }

  update(dt: number, _input: Input): void {
    this.position.y += this.speed * dt;

    // cull off-screen
    const offscreen = 20;
    if (this.position.y > CANVAS_H + offscreen) {
      this.alive = false;
    }

    // shoot down
    this.shootCooldown -= dt;
    if (this.canShoot()) {
      this.shootCooldown = this.shootInterval;
      // bullet creation handled by Game
      const bullet = new Bullet(this.position.x, this.position.y, "enemy", 80, 10);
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
}

export default Enemy;