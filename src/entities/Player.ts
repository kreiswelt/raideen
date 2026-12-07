import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W, STRAIGHT_UP, toRad } from "../core/Types";
import type Session from "../session/Session";
import Bullet, { type FireFn } from "./Bullet";
import Entity from "./Entity";


class Player extends Entity {
  readonly grazeRadius = 18;
  private readonly moveSpeed = 220; // pixel per sec
  private readonly bulletSpeed = 480; // pixel per sec
  private readonly fireRate = 10; // shots per sec
  private fireCooldown = 0;
  private powerLevel = 1;

  private readonly fire;

  private readonly invincibleInterval = 2; // seconds
  private invincibleCooldown = 0;

  constructor(fire: FireFn) {
    // radius 4 - small hitbox
    const hitbox = 4;
    super(CANVAS_W / 2, CANVAS_H - 100, hitbox);

    this.fire = fire;
  }

  update(dt: number, input: Input): void {
    if (this.isInvincible()) {
      this.invincibleCooldown = Math.max(0, this.invincibleCooldown - dt);
    }

    const dir = input.getMoveDirection();
    this.velocity.x = dir.x * this.moveSpeed;
    this.velocity.y = dir.y * this.moveSpeed;

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;

    this.clampToScreen();

    // auto fire
    this.fireCooldown -= dt;
    if (input.isShooting() && this.canShoot()) {
      this.fireVolley();
      this.fireCooldown = 1 / this.fireRate;
    }
  }

  private fireVolley(): void {
    const x = this.position.x;
    const y = this.position.y;
    const speed = this.bulletSpeed;

    switch (this.powerLevel) {
      case 1:
        this.fire(new Bullet(x, y, "player", speed, 10, STRAIGHT_UP));
        break;
      case 2:
        this.fire(new Bullet(x - 7, y, "player", speed, 8, STRAIGHT_UP));
        this.fire(new Bullet(x + 7, y, "player", speed, 8, STRAIGHT_UP));
        break;
      case 3:
        this.fire(new Bullet(x, y, "player", speed, 8, STRAIGHT_UP));
        this.fire(new Bullet(x - 6, y, "player", speed, 6, STRAIGHT_UP - toRad(10)));
        this.fire(new Bullet(x + 6, y, "player", speed, 6, STRAIGHT_UP + toRad(10)));
        break;
      default:
        this.fire(new Bullet(x - 5, y, "player", speed, 8, STRAIGHT_UP));
        this.fire(new Bullet(x + 5, y, "player", speed, 8, STRAIGHT_UP));
        this.fire(new Bullet(x - 10, y, "player", speed, 6, STRAIGHT_UP - toRad(14)));
        this.fire(new Bullet(x + 10, y, "player", speed, 6, STRAIGHT_UP + toRad(14)));
        break;
    }
  }

  private canShoot(): boolean {
    return this.fireCooldown <= 0;
  }

  private clampToScreen() {
    const margin = 16; // half sprite size
    this.position.x = Math.max(margin, Math.min(CANVAS_W - margin, this.position.x));
    this.position.y = Math.max(margin, Math.min(CANVAS_H - margin, this.position.y));
  }

  draw(renderer: Renderer): void {
    if (!this.alive) return;

    const ctx = renderer.Context;
    const blinkOff = this.isInvincible() && Math.floor(this.invincibleCooldown * 12) % 2 === 0;

    ctx.save();
    if (blinkOff) {
      ctx.globalAlpha = 0.35;
    }

    // sprite 24x24
    ctx.fillStyle = "#00aaff";
    ctx.fillRect(this.position.x - 12, this.position.y - 12, 24, 24);

    // hitbox
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  respawn(): void {
    this.alive = true;
    this.position.x = CANVAS_W / 2;
    this.position.y = CANVAS_H - 100;
    this.fireCooldown = 0;
    this.grantInvincibility(this.invincibleInterval);
  }

  apply(session: Session) {
    this.powerLevel = session.power;
  }

  grantInvincibility(seconds: number): void {
    this.invincibleCooldown = Math.max(this.invincibleCooldown, seconds);
  }

  isInvincible(): boolean {
    return this.invincibleCooldown > 0;
  }
}

export default Player;