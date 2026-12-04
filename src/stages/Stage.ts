import type Input from "../core/Input";
import type Renderer from "../core/Renderer";
import type { Vector2 } from "../core/Types";
import type Boss from "../entities/Boss";
import type { FireFn } from "../entities/Bullet";
import type Enemy from "../entities/Enemy";
import type { FormationEntry } from "../entities/Enemy";
import type Session from "../session/Session";

export type SpawnTimeline = {
  time: number;
  xCoords: number[];
  spawned: boolean;
  formation: FormationEntry;
};

abstract class Stage {
  abstract readonly background: string;
  abstract readonly fire: FireFn;
  abstract update(dt: number, input: Input, session: Session, enemies: Enemy[], playerPos: Vector2): void;
  abstract draw(renderer: Renderer): void;
  abstract isComplete(): boolean;
  abstract reset(): void;
  abstract getBosses(): Boss[];
}

export default Stage;