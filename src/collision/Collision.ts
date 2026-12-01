import type { Rect, Vector2 } from "../core/Types";


// circle vs circle
const circleCollides = (a: Vector2, ar: number, b: Vector2, br: number) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const distSq = dx * dx + dy * dy;
  const radSum = ar + br;
  return distSq <= radSum * radSum;
};

// rect vs rect
const rectCollides = (a: Rect, b: Rect) => {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
};

// circle vs rect
const circleRectCollides = (circle: Vector2, radius: number, rect: Rect) => {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;
  return distSq <= radius * radius;
}

export {
  circleCollides,
  rectCollides,
  circleRectCollides,
};