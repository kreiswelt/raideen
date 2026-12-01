import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import Entity from "./Entity";


class Player extends Entity {
  private readonly moveSpeed = 220; // pixel per sec
  private readonly fireRate = 10; // pixel per sec
  private fireCooldown = 0;
  private powerLevel = 1;

  constructor() {
    // radius 4 - small hitbox
    super(CANVAS_W / 2, CANVAS_H - 100, 4);
  }

  update(dt: number, input: Input): void {
    const dir = input.getMoveDirection();
    this.velocity.x = dir.x * this.moveSpeed;
    this.velocity.y = dir.y * this.moveSpeed;

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;

    this.clampToScreen();

    // auto fire
    this.fireCooldown -= dt;
    if (input.isShooting() && this.fireCooldown <= 0) {
      this.fire(); // just reset first
      this.fireCooldown = 1 / this.fireRate;
    }
  }

  private fire() {
    // placeholder
    console.log('fire');
  }

  private clampToScreen() {
    const margin = 16; // half sprite size
    this.position.x = Math.max(margin, Math.min(CANVAS_W - margin, this.position.x));
    this.position.y = Math.max(margin, Math.min(CANVAS_H - margin, this.position.y));
  }

  draw(renderer: Renderer): void {
    const ctx = renderer.Context;

    // sprite 24x24
    ctx.fillStyle = "#00aaff";
    ctx.fillRect(this.position.x - 12, this.position.y - 12, 24, 24);

    // hitbox
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default Player;