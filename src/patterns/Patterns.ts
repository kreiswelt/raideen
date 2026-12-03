import { STRAIGHT_DOWN, toRad, type Vector2 } from "../core/Types";
import Bullet from "../entities/Bullet";
import type { BulletOwner } from "../entities/Bullet";

export type MovementPattern = (t:number) => Vector2;
export type ShootPattern = (owner: BulletOwner, x: number, y: number) => Bullet[];

const straightVelocity = (): Vector2 => {
  return {
    x: 0,
    y: 1,
  };
};

const sineVelocity = (amplitude = 0.3, frequency = 0.02, t: number): Vector2 => {
  return {
    x: Math.sin(frequency * t) * amplitude,
    y: 1,
  }
};

const burstBullets = (
  owner: BulletOwner,
  x: number,
  y: number,
  count: number,
  spreadDeg: number,
  speed: number,
  baseAngle = STRAIGHT_DOWN,
): Bullet[] => {
  const bullets: Bullet[] = [];
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * toRad(spreadDeg);
    const angle = baseAngle + offset;
    const bullet = new Bullet(x, y, owner, speed, 10, angle);
    bullets.push(bullet);
  }
  return bullets;
};

const aimedBullets = (
  owner: BulletOwner,
  x: number,
  y: number,
  speed: number,
  target: Vector2
): Bullet[] => {
  const dx = target.x - x;
  const dy = target.y - y;
  const angle = Math.atan2(dy, dx);
  const bullet = new Bullet(x, y, owner, speed, 10, angle);
  return [bullet];
};

const burstAimedBullets = (
  owner: BulletOwner,
  x: number,
  y: number,
  speed: number,
  count: number,
  spread: number,
  target: Vector2
): Bullet[] => {
  const bullets: Bullet[] = [];

  const dx = target.x - x;
  const dy = target.y - y;
  const baseAngle = Math.atan2(dy, dx);

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * toRad(spread);
    const angle = baseAngle + offset;
    const bullet = new Bullet(x, y, owner, speed, 10, angle);
    bullets.push(bullet);
  }

  return bullets;
};

const radialRings = (
  owner: BulletOwner,
  x: number,
  y: number,
  speed: number,
  count: number,
  startOffsetRad = 0
): Bullet[] => {
  const bullets: Bullet[] = [];
  
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i++) {
    const angle = startOffsetRad + i * step;
    const bullet = new Bullet(x, y, owner, speed, 10, angle);
    bullets.push(bullet);
  }

  return bullets;
};

export const straight = (): MovementPattern => () => straightVelocity();

export const sine = (
  amplitude = 0.3,
  frequency = 0.02
): MovementPattern => (t) => sineVelocity(amplitude, frequency, t);

export const burst = (
  count: number,
  spreadDeg: number,
  speed: number,
): ShootPattern => (owner, x, y) => burstBullets(owner, x, y, count, spreadDeg, speed);

export {
  straightVelocity,
  sineVelocity,
  burstBullets,
  aimedBullets,
  burstAimedBullets,
  radialRings,
};
