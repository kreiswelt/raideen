import { circleCollides } from "../collision/Collision";
import type Bullet from "../entities/Bullet";
import Enemy from "../entities/Enemy";
import Player from "../entities/Player";
import Input from "./Input";
import Renderer from "./Renderer";
import { CANVAS_W, FIXED_DT, type GameState } from "./Types";

class Game {
  private readonly renderer: Renderer;
  private readonly input: Input;
  private readonly player: Player;

  private state: GameState = 'playing'; //testing
  private accumulator: number = 0;
  private maxFrameTime = 0.25; // cap delta

  private playerBullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private enemySpawnTimer = 0;
  private readonly enemySpawnInterval = 1.5; //seconds

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.player = new Player(b => this.playerBullets.push(b));
  }

  public start() {
    let lastTime = performance.now();

    const loop = (now: number) => {
      // 1. compute seconds since previous time, capped up to Max Frame time
      const frameTime = Math.min((now - lastTime) / 1000, this.maxFrameTime);
      lastTime = now; // update for next frame

      this.accumulator += frameTime;

      // 2. Fixed timestep updates
      while (this.accumulator >= FIXED_DT) {
        this.update(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      // 3. Draw once per rendered frame
      // updating N times then draw once
      this.draw();

      // schedule next frame
      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  protected update(dt: number) {
    switch (this.state) {
      case 'playing':
        this.player.update(dt, this.input);

        this.playerBullets = this.playerBullets.filter(b => b.alive);
        this.enemyBullets = this.enemyBullets.filter(b => b.alive);
        this.enemies = this.enemies.filter(e => e.alive);

        for (const b of this.playerBullets) b.update(dt, this.input);
        for (const b of this.enemyBullets) b.update(dt, this.input);
        for (const e of this.enemies) e.update(dt, this.input);

        // collision: player bullets vs enemies
        for (const b of this.playerBullets) {
          if (!b.alive) continue;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (circleCollides(b.position, b.radius, e.position, e.radius)) {
              b.alive = false;
              e.alive = false;
              // score
              break;
            }
          }
        }

        // collision: enemy bullets vs player
        for (const b of this.enemyBullets) {
          if (!b.alive) continue;
          if (circleCollides(b.position, b.radius, this.player.position, this.player.radius)) {
            b.alive = false;
            // player got hit
          }
        }

        // spawn enemies
        this.enemySpawnTimer += dt;
        if (this.enemySpawnTimer >= this.enemySpawnInterval) {
          this.enemySpawnTimer = 0;
          const x = 50 + Math.random() * (CANVAS_W - 100);

          const e = new Enemy(x, -20, b => this.enemyBullets.push(b));
          this.enemies.push(e);
        }
        break;
    }
    this.input.endFrame();
  }

  protected draw() {
    this.renderer.clear('#000');
    this.player.draw(this.renderer);

    for (const b of this.playerBullets) b.draw(this.renderer);
    for (const b of this.enemyBullets) b.draw(this.renderer);
    for (const e of this.enemies) e.draw(this.renderer);
  }
}

export default Game;