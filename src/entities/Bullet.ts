import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import Entity from "./Entity";

type BulletOwner = "player" | "enemy";
type FireFn = (b: Bullet) => void;

class Bullet extends Entity {
  readonly owner: BulletOwner;
  readonly speed: number;
  readonly damage: number;

  constructor(x: number, y: number, owner: BulletOwner, speed: number, damage: number) {
    const hitbox = 3; // small hitbox
    super(x, y, hitbox);

    this.owner = owner;
    this.speed = speed;
    this.damage = damage;

    this.velocity.y = this.speed * (owner === "player" ? -1 : 1);
  }

  update(dt: number, _input: Input): void {
    this.position.y += this.velocity.y * dt;

    // cull off-screen bullets
    const offscreen = 10;
    if (this.position.y < -(offscreen) || 
      this.position.y > (CANVAS_H + offscreen) ||
      this.position.x < -(offscreen) ||
      this.position.x > (CANVAS_W + offscreen)) {
        this.alive = false;
      }
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;
    ctx.fillStyle = this.owner === "player" ? "#ffff00" : "#ff4444";
    ctx.fillRect(this.position.x - 2, this.position.y - 8, 4, 8);
  }
}

export default Bullet;
export type { BulletOwner, FireFn };