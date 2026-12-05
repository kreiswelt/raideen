import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W, type Vector2 } from "../core/Types";
import { sine, type MovementPattern } from "../patterns/Patterns";
import Entity from "./Entity";

export type PowerUpType = 'P'  | 'B' | '1UP';

class PowerUp extends Entity {
  readonly type: PowerUpType;
  private pattern: MovementPattern;
  private duration: number = 8 // sec
  private speed = 90;
  private age = 0; // internal game time since spawn

  constructor(x: number, y: number, type: PowerUpType) {
    const hitbox = 10;
    super(x, y, hitbox);

    this.type = type;
    this.pattern = sine(0.8, 1);
  }

  private getPosition(t: number): Vector2 {
    return this.pattern(t);
  }

  update(dt: number, _input: Input): void {
    this.age += dt;
    this.duration -= dt;

    if (this.duration <= 0) {
      this.alive = false;
    }

    const direction = this.getPosition(this.duration);
    this.position.x += this.speed * direction.x * dt;
    this.position.y += this.speed * direction.y * dt;

    // cull off
    const offset = 20;
    if (this.position.x < -offset ||
      this.position.x > CANVAS_W + offset ||
      this.position.y > CANVAS_H + offset
    ) {
      this.alive = false;
    }
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;

    const mapper = {
      'P': {
        color: "cyan",
      },
      'B': {
        color: "red",
      },
      '1UP': {
        color: "green"
      },
    };
    ctx.fillStyle = mapper[this.type].color;
    ctx.fillRect(this.position.x - 10, this.position.y - 10, 20, 20);

    // hitbox
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default PowerUp;