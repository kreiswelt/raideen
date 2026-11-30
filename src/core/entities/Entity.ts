import type Input from "../Input";
import type Renderer from "../Renderer";
import type { Vector2 } from "../Types";


abstract class Entity {
  position: Vector2;
  velocity: Vector2;
  radius: number;
  alive: boolean;

  constructor(x: number, y: number, radius: number) {
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.radius = radius;
    this.alive = true;
  }

  abstract update(dt: number, input: Input): void;
  abstract draw(renderer: Renderer): void;
}

export default Entity;