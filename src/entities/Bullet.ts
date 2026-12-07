import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W, STRAIGHT_UP, type Vector2 } from "../core/Types";
import Entity from "./Entity";

type BulletOwner = "player" | "enemy";
type FireFn = (b: Bullet) => void;

class Bullet extends Entity {
  readonly owner: BulletOwner;
  readonly speed: number;
  readonly damage: number;
  readonly angle: number;
  grazed = false;

  constructor(x: number,
    y: number,
    owner: BulletOwner,
    speed: number,
    damage: number,
    angle = STRAIGHT_UP, //radian
    velocity: Vector2 | null = null,
  ) {
    const hitbox = 3; // small hitbox
    super(x, y, hitbox);

    this.owner = owner;
    this.speed = speed;
    this.damage = damage;
    this.angle = angle;

    if (velocity) {
      this.velocity = velocity;
    } else {
      this.velocity.x = this.speed * Math.cos(angle);
      this.velocity.y = this.speed * Math.sin(angle);
    }
  }

  update(dt: number, _input: Input): void {
    this.position.x += this.velocity.x * dt;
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
    const color = this.owner === "player" ? "#ffff00" : "#ff4444";
    const tipColor = "cyan";

    this.drawRotatedUpwardRect(
      ctx,
      this.position.x - 2,
      this.position.y - 8,
      4,
      8,
      this.angle + STRAIGHT_UP,
      color,
      tipColor
    );
  }

  private drawRotatedUpwardRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    angle: number,
    color: string,
    tipColor: string | null = null,
  ): void {
    const tipHeight = tipColor ? height * 0.25 : 0;
    const bodyHeight = height - tipHeight;

    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(-width / 2, -height / 2, width, bodyHeight);

    if (tipColor) {
      ctx.fillStyle = tipColor;
      ctx.fillRect(-width / 2, -height / 2 + bodyHeight, width, tipHeight);
    }

    ctx.restore();
  }
}

export default Bullet;
export type { BulletOwner, FireFn };