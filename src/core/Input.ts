import type { Vector2 } from "./Types";


class Input {
  private keys: Set<string> = new Set();
  private pressedThisFrame: Set<string> = new Set();

  constructor() {
    window.addEventListener("keydown", (e: KeyboardEvent) => {
      if (
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "Space"
      ) {
        e.preventDefault();
      }

      if (!this.keys.has(e.code)) {
        this.pressedThisFrame.add(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    });
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  // was pressed since last endFrame() call?
  wasPressed(code: string): boolean {
    return this.pressedThisFrame.has(code);
  }

  wasAnyPressed(): boolean {
    return this.pressedThisFrame.size > 0;
  }

  // call at the end of each update tick to clear "just pressed" state
  endFrame(): void {
    this.pressedThisFrame.clear();
  }

  getMoveDirection(): Vector2 {
    let x = 0;
    let y = 0;

    if (this.isDown("ArrowLeft") || this.isDown("KeyA")) x -= 1;
    if (this.isDown("ArrowRight") || this.isDown("KeyD")) x += 1;
    if (this.isDown("ArrowUp") || this.isDown("KeyW")) y -= 1;
    if (this.isDown("ArrowDown") || this.isDown("KeyS")) y += 1;

    // normalize to slow down diagonal movement
    const len = Math.sqrt(x * x + y * y);
    if (len > 0) {
      x /= len;
      y /= len;
    }

    return { x, y };
  }

  isShooting(): boolean {
    return this.isDown("Space") || this.isDown("KeyZ");
  }

  isBomb(): boolean {
    return this.isDown("KeyX");
  }
}

export default Input;