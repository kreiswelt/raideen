import { circleCollides } from "../collision/Collision";
import type { FireFn } from "../entities/Bullet";
import type Bullet from "../entities/Bullet";
import { createExplosion, Effect } from "../entities/Effect";
import Enemy, { Minion } from "../entities/Enemy";
import Player from "../entities/Player";
import PowerUp from "../entities/PowerUp";
import { createMode, MODES, type GameModeId } from "../gamemode/GameMode";
import Session from "../session/Session";
import type Stage from "../stages/Stage";
import Stage1 from "../stages/Stage1";
import UI from "../ui/UI";
import DropBag, { type DropEntry } from "../utils/DropBag";
import Input from "./Input";
import Renderer from "./Renderer";
import { CANVAS_H, CANVAS_W, FIXED_DT, type GameState } from "./Types";

class Game {
  private readonly renderer: Renderer;
  private readonly input: Input;
  private readonly player: Player;

  private state: GameState = 'title';
  private accumulator: number = 0;
  private maxFrameTime = 0.25; // cap delta

  private playerBullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private powerUps: PowerUp[] = [];
  private effects: Effect[] = [];
  private dropBag = new DropBag<DropEntry>([
    null, null, 'P', null, null,
    null, 'B', null, null, 'P',
    null, null, null, null, '1UP',
    null, null, null, 'P', null,
  ]);

  private explosiveBag = new DropBag<number>([
    0.7, 0.3, 0.5, 0.2, 0.8, 0.4, 0.6
  ]);

  private session: Session;
  private ui: UI;
  private modeId: GameModeId = 'arcade';

  private currentStage: Stage;
  private spawnEnemyBullets: FireFn = (bullet) => this.enemyBullets.push(bullet);

  private modeSelectionIndex = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.player = new Player((b) => this.playerBullets.push(b));

    this.session = new Session(createMode(this.modeId));
    this.ui = new UI();

    this.currentStage = new Stage1(this.spawnEnemyBullets);
  }

  public startNewGame() {
    this.session = new Session(createMode(this.modeId));
    this.session.reset();
    this.dropBag.reset();
    this.explosiveBag.reset();
    this.currentStage.reset();
    this.playerBullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.powerUps = [];
    this.effects = [];
    this.player.respawn();
    this.player.apply(this.session);
    this.state = 'playing';
  }

  public continueGame() {
    if (!this.session.useContinue()) return;
    this.playerBullets = [];
    this.enemyBullets = [];
    this.player.respawn();
    this.player.apply(this.session);
    this.state = 'playing';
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
        this.powerUps = this.powerUps.filter(p => p.alive);

        for (const b of this.playerBullets) b.update(dt, this.input);
        for (const b of this.enemyBullets) b.update(dt, this.input);
        for (const e of this.enemies) e.update(dt, this.input);
        for (const p of this.powerUps) p.update(dt, this.input);

        // collision: player bullets vs enemies
        for (const b of this.playerBullets) {
          if (!b.alive) continue;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (circleCollides(b.position, b.radius, e.position, e.radius)) {
              this.blastMinion(e, b.damage, 30, 100);
              b.alive = false;
              break;
            }
          }

          if (!b.alive) continue;
          for (const e of this.currentStage.getBosses()) {
            if (!e.alive) continue;
            if (circleCollides(b.position, b.radius, e.position, e.radius)) {
              this.blastMinion(e, b.damage, 100, 1000);
              b.alive = false;
              break;
            }
          }
        }

        // collision: powerUps vs player (always active, even while invincible)
        for (const p of this.powerUps) {
          if (!p.alive) continue;
          if (circleCollides(p.position, p.radius, this.player.position, this.player.radius)) {
            p.alive = false;
            this.session.mutate(p);
            this.player.apply(this.session);
          }
        }

        // collision: enemy bullets & enemies/bosses vs player
        if (!this.player.isInvincible()) {
          let hit = false;
          for (const b of this.enemyBullets) {
            if (!b.alive) continue;
            if (circleCollides(b.position, b.radius, this.player.position, this.player.radius)) {
              b.alive = false;
              this.damagePlayer();
              hit = true;
              break;
            }
          }

          if (!hit) {
            for (const x of [...this.enemies, ...this.currentStage.getBosses()]) {
              if (!x.alive) continue;
              if (circleCollides(x.position, x.radius, this.player.position, this.player.radius)) {
                this.damagePlayer();
                break;
              }
            }
          }
        }

        // spawn enemies
        // Handled by currentStage

        // check stage completion
        if (this.currentStage.isComplete()) {
          this.state = 'stageclear';
        }

        // bomb
        if (this.input.wasPressed("KeyX") && this.session.useBomb()) {
          this.dropBomb();
        }

        this.effects = this.effects.filter(e => e.alive);
        for (const e of this.effects) e.update(dt, this.input);
        break;
      case 'title':
      case 'modeselect':
      case 'stageclear':
      case 'gameover':
        break;
    }

    if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
      else if (this.state === 'stageclear') this.state = 'title';
      else if (this.state === 'gameover') this.state = 'title';
      else if (this.state === 'modeselect') this.state = 'title';
    }

    if (this.input.wasPressed("Enter") || this.input.wasPressed("Space")) {
      if (this.state === 'title') this.state = 'modeselect';
      else if (this.state === 'modeselect') this.startNewGame();
      else if (this.state === 'stageclear') this.state = 'title';
      else if (this.state === 'gameover' && this.session.canContinue()) {
        this.continueGame();
      }
    }

    if (this.state === 'modeselect') {
      if (this.input.wasPressed('ArrowDown')) {
        this.modeSelectionIndex++;
      }
      if (this.input.wasPressed('ArrowUp')) {
        this.modeSelectionIndex--;
      }
      this.modeSelectionIndex = (this.modeSelectionIndex + MODES.length) % MODES.length;
      this.modeId = MODES[this.modeSelectionIndex];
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
    for (const p of this.powerUps) p.draw(this.renderer);
    for (const e of this.effects) e.draw(this.renderer);

    this.ui.drawHUD(this.renderer, this.session);
    if (this.state === 'title') this.ui.drawTitle(this.renderer);
    if (this.state === 'modeselect') this.ui.drawModeSelect(this.renderer, this.modeId);
    if (this.state === 'paused') this.ui.drawPause(this.renderer);
    if (this.state === 'gameover') this.ui.drawGameOver(this.renderer, this.session);
    if (this.state === 'stageclear') this.ui.drawStageClear(this.renderer, this.session);
  }

  private damagePlayer(): void {
    this.effects.push(...createExplosion(this.player.position.x, this.player.position.y));

    if (!this.session.loseLife()) {
      this.player.alive = false;
      this.state = 'gameover';
    } else {
      this.player.respawn();
    }
    this.player.apply(this.session);
  }

  private blastMinion(e: Minion, amount: number, particleCount: number, killScore: number): void {
    e.takeDamage(amount);
    if (!e.alive) {
      this.effects.push(...createExplosion(e.position.x, e.position.y, particleCount));
      this.session.addScore(killScore);

      const drop = this.dropBag.next();
      if (drop) {
        this.powerUps.push(new PowerUp(e.position.x, e.position.y, drop));
      }
    }
  }

  private dropBomb(): void {
    // bomb does heavy damage and grants brief invincibility
    const bomb = { damage: 30 };
    this.player.grantInvincibility(1.5);

    // clear enemy bullets
    this.enemyBullets.forEach(b => b.alive = false);

    // damage all enemies
    for (const e of this.enemies) {
      if (e.alive) {
        this.blastMinion(e, bomb.damage, 30, 100);
      }
    }
    for (const boss of this.currentStage.getBosses()) {
      if (boss.alive) {
        this.blastMinion(boss, bomb.damage, 100, 1000);
      }
    }

    // bomb explosion
    for (let i = 0; i < 5; i++) {
      this.effects.push(...createExplosion(
        this.explosiveBag.next() * CANVAS_W,
        this.explosiveBag.next() * CANVAS_H,
        150
      ));
    }
  }
}

export default Game;