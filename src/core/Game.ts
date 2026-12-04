import { circleCollides } from "../collision/Collision";
import type { FireFn } from "../entities/Bullet";
import type Bullet from "../entities/Bullet";
import type Enemy from "../entities/Enemy";
import Player from "../entities/Player";
import { createMode, type GameModeId } from "../gamemode/GameMode";
import Session from "../session/Session";
import type Stage from "../stages/Stage";
import Stage1 from "../stages/Stage1";
import UI from "../ui/UI";
import Input from "./Input";
import Renderer from "./Renderer";
import { FIXED_DT, type GameState } from "./Types";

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

  private session: Session;
  private ui: UI;
  private modeId: GameModeId = 'arcade';

  private currentStage: Stage;
  private spawnEnemyBullets: FireFn = (bullet) => this.enemyBullets.push(bullet);

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.player = new Player((b) => this.playerBullets.push(b));

    this.session = new Session(createMode(this.modeId));
    this.ui = new UI();

    this.currentStage = new Stage1(this.spawnEnemyBullets);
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

        this.currentStage.update(dt, this.input, this.session, this.enemies, this.player.position);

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
              e.getHit(b);
              b.alive = false;
              // score
              this.session.addScore(10);
              break;
            }
          }

          for (const e of this.currentStage.getBosses()) {
            if (!e.alive) continue;
            if (circleCollides(b.position, b.radius, e.position, e.radius)) {
              e.getHit(b);
              b.alive = false;
              // score
              this.session.addScore(100);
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
            if (!this.session.loseLife()){
              this.state='gameover';
            } else {
              this.player.respawn(); // reset position to bottom center
            }
          }
        }

        // spawn enemies
        // Handled by currentStage

        break;
    }

    if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
    }

    this.input.endFrame();
  }

  protected draw() {
    this.renderer.clear('#000');
    this.currentStage.draw(this.renderer);
    this.player.draw(this.renderer);

    for (const b of this.playerBullets) b.draw(this.renderer);
    for (const b of this.enemyBullets) b.draw(this.renderer);
    for (const e of this.enemies) e.draw(this.renderer);

    this.ui.drawHUD(this.renderer, this.session);
    if (this.state === 'paused') this.ui.drawPause(this.renderer);
    if (this.state === 'gameover') this.ui.drawGameOver(this.renderer, this.session);
  }
}

export default Game;