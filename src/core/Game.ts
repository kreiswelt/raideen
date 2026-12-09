import AudioManager from "../audio/Audio";
import { circleCollides } from "../collision/Collision";
import type { FireFn } from "../entities/Bullet";
import type Bullet from "../entities/Bullet";
import { createExplosion, createGrazeSparks, Effect } from "../entities/Effect";
import Enemy, { Minion } from "../entities/Enemy";
import Player from "../entities/Player";
import PowerUp from "../entities/PowerUp";
import { createMode, MODES, type GameModeId } from "../gamemode/GameMode";
import SaveManager from "../save/Save";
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
  private readonly audio: AudioManager;
  private readonly save: SaveManager;
  private modeId: GameModeId = 'arcade';

  private currentStage: Stage;
  private spawnEnemyBullets: FireFn = (bullet) => this.enemyBullets.push(bullet);

  private modeSelectionIndex = 0;
  private wasBossActive = false;
  private static readonly STAGE_CLEAR_DELAY = 2; // seconds to savour the final explosion/drops
  private stageClearTimer: number | null = null; // null = stage not cleared yet
  private isNewHighScore = false;
  private entryInitials = ["A", "A", "A"];
  private entryCursor = 0;
  private readonly initialChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.save = new SaveManager();
    this.audio = new AudioManager();
    this.audio.applySettings(this.save.getSettings());

    this.player = new Player((b) => {
      this.playerBullets.push(b);
      this.audio.playSfx("shot");
    });

    this.session = this.createSession(this.modeId);
    this.ui = new UI();

    this.currentStage = new Stage1(this.spawnEnemyBullets);
  }

  private createSession(modeId: GameModeId): Session {
    const session = new Session(createMode(modeId));
    session.onExtend = () => this.audio.playSfx("extend");
    return session;
  }

  public startNewGame() {
    this.session = this.createSession(this.modeId);
    this.session.reset();
    this.dropBag.reset();
    this.explosiveBag.reset();
    this.currentStage.reset();
    this.playerBullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.powerUps = [];
    this.effects = [];
    this.wasBossActive = false;
    this.stageClearTimer = null;
    this.isNewHighScore = false;
    this.player.respawn();
    this.player.apply(this.session);
    this.state = 'playing';
    this.audio.playBgm(this.modeId === 'bossrush' ? 'boss' : 'stage1');
  }

  public continueGame() {
    if (!this.session.useContinue()) return;
    this.playerBullets = [];
    this.enemyBullets = [];
    this.stageClearTimer = null;
    this.isNewHighScore = false;
    this.player.respawn();
    this.player.apply(this.session);
    this.state = 'playing';
    const bossActive = this.currentStage.getBosses().some(b => b.alive);
    this.audio.playBgm(bossActive ? 'boss' : 'stage1');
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
    if (this.input.wasAnyPressed()) {
      this.audio.unlock();
    }

    if (this.input.wasPressed("KeyM")) {
      const muted = this.audio.toggleMute();
      this.save.updateSettings({ muted });
    }

    switch (this.state) {
      case 'playing':
        this.player.update(dt, this.input);

        this.currentStage.update(dt, this.input, this.session, this.enemies, this.player.position);

        const bossActive = this.currentStage.getBosses().some(b => b.alive);
        if (bossActive && !this.wasBossActive) {
          this.audio.playSfx("bossWarning");
          this.audio.playBgm("boss");
        } else if (!bossActive && this.wasBossActive) {
          this.audio.playBgm("stage1");
        }
        this.wasBossActive = bossActive;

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
              this.blastMinion(e, b.damage, 100, 1000, true);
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
            this.audio.playSfx(p.type === '1UP' ? 'extend' : 'powerup');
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
            } else if (!b.grazed && circleCollides(b.position, b.radius, this.player.position, this.player.grazeRadius)) {
              b.grazed = true;
              this.session.addGraze(50);
              this.audio.playSfx("graze");
              this.effects.push(...createGrazeSparks(b.position.x, b.position.y));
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

        if (this.state === 'playing') {
          // check stage completion: delay the StageClear screen by 2s so the
          // final explosion plays out and drops can still be collected.
          // Enemy bullets are cleared and the player is invincible meanwhile,
          // so clearing the stage can never be followed by a cheap death.
          if (this.stageClearTimer === null && this.currentStage.isComplete()) {
            this.stageClearTimer = Game.STAGE_CLEAR_DELAY;
            this.enemyBullets.forEach(b => b.alive = false);
            this.player.grantInvincibility(Game.STAGE_CLEAR_DELAY);
          } else if (this.stageClearTimer !== null) {
            this.stageClearTimer -= dt;
            if (this.stageClearTimer <= 0) {
              this.stageClearTimer = null;
              this.state = 'stageclear';
              this.audio.stopBgm();
              this.save.unlockStage(this.session.stageIndex + 1);
              this.updateNewHighScoreFlag();
            }
          }

          // bomb
          if (this.input.wasPressed("KeyX") && this.session.useBomb()) {
            this.dropBomb();
          }
        }

        this.effects = this.effects.filter(e => e.alive);
        for (const e of this.effects) e.update(dt, this.input);
        break;
      case 'title':
      case 'modeselect':
      case 'stageclear':
      case 'gameover':
      case 'highscoreentry':
        break;
    }

    if (this.input.wasPressed("KeyP")) {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.audio.pauseBgm();
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.audio.resumeBgm();
      }
    }

    if (this.input.wasPressed("Escape")) {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.audio.pauseBgm();
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.audio.resumeBgm();
      } else if (this.state === 'stageclear' || this.state === 'gameover') {
        this.finishRun();
      } else if (this.state === 'modeselect' || this.state === 'highscoreentry') {
        this.state = 'title';
        this.audio.stopBgm();
      }
    }

    if (this.input.wasPressed("Enter") || this.input.wasPressed("Space")) {
      if (this.state === 'title') {
        this.state = 'modeselect';
        this.audio.playSfx("menuConfirm");
      } else if (this.state === 'modeselect') {
        this.audio.playSfx("menuConfirm");
        this.startNewGame();
      } else if (this.state === 'stageclear') {
        this.audio.playSfx("menuConfirm");
        this.finishRun();
      } else if (this.state === 'gameover') {
        this.audio.playSfx("menuConfirm");
        if (this.session.canContinue()) {
          this.continueGame();
        } else {
          this.finishRun();
        }
      } else if (this.state === 'highscoreentry') {
        this.save.recordScore(
          this.modeId,
          this.session.score,
          this.session.stageIndex + 1,
          this.entryInitials.join(""),
        );
        this.audio.playSfx("menuConfirm");
        this.state = 'title';
      }
    }

    if (this.state === 'modeselect') {
      let moved = false;
      if (this.input.wasPressed('ArrowDown')) {
        this.modeSelectionIndex++;
        moved = true;
      }
      if (this.input.wasPressed('ArrowUp')) {
        this.modeSelectionIndex--;
        moved = true;
      }
      if (moved) {
        this.modeSelectionIndex = (this.modeSelectionIndex + MODES.length) % MODES.length;
        this.modeId = MODES[this.modeSelectionIndex];
        this.audio.playSfx("menuMove");
      }
    }

    if (this.state === 'highscoreentry') {
      this.handleHighScoreEntryInput();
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

    const muted = this.audio.isMuted();
    const bestForMode = this.save.getBestScore(this.modeId);

    this.ui.drawHUD(this.renderer, this.session, bestForMode, muted);
    if (this.state === 'title') {
      this.ui.drawTitle(
        this.renderer,
        this.save.getBestScore('arcade'),
        muted,
        this.save.getTopScores('arcade'),
      );
    }
    if (this.state === 'modeselect') {
      this.ui.drawModeSelect(this.renderer, this.modeId, this.save.getTopScores(this.modeId));
    }
    if (this.state === 'paused') this.ui.drawPause(this.renderer);
    if (this.state === 'gameover') this.ui.drawGameOver(this.renderer, this.session, this.isNewHighScore);
    if (this.state === 'stageclear') this.ui.drawStageClear(this.renderer, this.session, this.isNewHighScore);
    if (this.state === 'highscoreentry') {
      this.ui.drawHighScoreEntry(this.renderer, this.session, this.entryInitials, this.entryCursor);
    }
  }

  private handleHighScoreEntryInput(): void {
    if (this.input.wasPressed("ArrowLeft")) {
      this.entryCursor = (this.entryCursor + 2) % 3;
      this.audio.playSfx("menuMove");
    } else if (this.input.wasPressed("ArrowRight")) {
      this.entryCursor = (this.entryCursor + 1) % 3;
      this.audio.playSfx("menuMove");
    } else if (this.input.wasPressed("ArrowUp")) {
      this.cycleEntryChar(1);
    } else if (this.input.wasPressed("ArrowDown")) {
      this.cycleEntryChar(-1);
    }
  }

  private cycleEntryChar(delta: number): void {
    const current = this.entryInitials[this.entryCursor] ?? "A";
    const idx = this.initialChars.indexOf(current);
    const nextIdx = ((idx < 0 ? 0 : idx) + delta + this.initialChars.length) % this.initialChars.length;
    this.entryInitials[this.entryCursor] = this.initialChars[nextIdx];
    this.audio.playSfx("menuMove");
  }

  private updateNewHighScoreFlag(): void {
    this.isNewHighScore =
      this.modeId !== "practice" &&
      this.session.score > this.save.getBestScore(this.modeId);
  }

  private finishRun(): void {
    this.audio.stopBgm();
    if (this.save.qualifiesForTopScores(this.modeId, this.session.score)) {
      this.entryCursor = 0;
      this.state = 'highscoreentry';
    } else {
      this.state = 'title';
    }
  }

  private damagePlayer(): void {
    // Autobomb: consume 1 bomb instead of losing a life when available
    if (this.session.bombs > 0 && this.session.useBomb()) {
      this.dropBomb();
      return;
    }

    this.audio.playSfx("playerHit");
    this.effects.push(...createExplosion(this.player.position.x, this.player.position.y));

    if (!this.session.loseLife()) {
      this.player.alive = false;
      this.state = 'gameover';
      this.audio.stopBgm();
      this.updateNewHighScoreFlag();
    } else {
      this.player.respawn();
    }
    this.player.apply(this.session);
  }

  private blastMinion(
    e: Minion,
    amount: number,
    particleCount: number,
    killScore: number,
    isBoss = false,
  ): void {
    e.takeDamage(amount);
    if (!e.alive) {
      this.audio.playSfx(isBoss ? "bossExplosion" : "explosion");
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
    this.audio.playSfx("bomb");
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
        this.blastMinion(boss, bomb.damage, 100, 1000, true);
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