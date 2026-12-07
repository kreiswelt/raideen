import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import Entity from "./Entity";


class Effect extends Entity {
  private alpha: number;
  private decay: number;
  private hue: number;

  constructor(x: number, y: number, hue = Math.floor(Math.random() * 45), speedScale = 1) {
    super(x, y, Math.random() * 3 + 1);

    // Random angle and speed create a circular burst
    const angle = Math.random() * Math.PI * 2;
    const speed = (Math.random() * 6 + 2) * speedScale;
    this.velocity.x = Math.cos(angle) * speed;
    this.velocity.y = Math.sin(angle) * speed;

    this.alpha = 1; // Opacity (1 = fully visible, 0 = invisible)
    this.decay = Math.random() * 0.02 + 0.015; // Fade speed

    this.hue = hue;
  }

  update(_dt: number, _input: Input): void {
    if (this.alpha <= 0) {
      this.alive = false;
    }

    this.velocity.x *= 0.96; // Air friction slows particles down
    this.velocity.y *= 0.96;

    this.velocity.y += 0.08; // Slight gravity pulls sparks down

    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;
    this.alpha -= this.decay;
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;

    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.fillStyle = `hsl(${this.hue}, 100%, 55%)`;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const createExplosion = (x: number, y: number, count = 60): Effect[] => {
  const result: Effect[] = [];
  for (let i = 0; i < count; i++) {
    result.push(new Effect(x, y));
  }
  return result;
}

const createGrazeSparks = (x: number, y: number, count = 4): Effect[] => {
  const result: Effect[] = [];
  for (let i = 0; i < count; i++) {
    result.push(new Effect(x, y, 185 + Math.floor(Math.random() * 25), 0.55));
  }
  return result;
}

export {
  createExplosion,
  createGrazeSparks,
  Effect,
}