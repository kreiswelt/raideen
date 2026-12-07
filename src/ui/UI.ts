import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import { MODES, type GameModeId } from "../gamemode/GameMode";
import type Session from "../session/Session";


class UI {
  private readonly centerX = CANVAS_W / 2;

  drawHUD(renderer: Renderer, session: Session) {
    const ctx = renderer.Context;

    const padding = 8;
    ctx.fillStyle = "#fff";
    ctx.font = "16px monospace";
    ctx.textAlign = "right";
    ctx.fillText(`SCORE ${session.score.toString().padStart(8, '0')}`, CANVAS_W - padding, 20);

    ctx.textAlign = "left";

    let remainingLives = `${'▲'.repeat(Math.min(session.lives, 5))}`;
    if (session.mode.startingLives >= 99) {
      remainingLives = "∞";
    }
    ctx.fillText(`LIVES ${remainingLives}`, padding, 20);

    let remainingBombs = `${'●'.repeat(Math.min(session.bombs, 5))}`;
    if (session.mode.startingBombs >= 99)  {
      remainingBombs = "∞";
    }
    ctx.fillText(`BOMBS ${remainingBombs}`, padding, 40);
    ctx.fillText(`POWER ${session.power}`, padding, 60);
  }

  drawPause(renderer: Renderer) {
    const ctx = renderer.Context;

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", this.centerX, 320);

    ctx.font = "16px monospace";
    ctx.fillText("Press P to resume", this.centerX, 350);
  }

  drawGameOver(renderer: Renderer, session: Session) {
    const ctx = renderer.Context;

    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", this.centerX, 280);

    ctx.font = "18px monospace";
    ctx.fillText(`SCORE ${session.score}`, this.centerX, 320);

    if (session.canContinue()) {
      const remaining = session.remainingContinues();
      const label = Number.isFinite(remaining) ? `${remaining} left` : '∞';
      ctx.fillText(`Press Enter to Continue (${label})`, this.centerX, 360);
    }
    ctx.fillText("Press Esc for Menu", this.centerX, 390);
  }

  drawTitle(renderer: Renderer) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("R A I D E N", this.centerX, 280);

    ctx.font = "18px monospace";
    ctx.fillText("Press Enter to start", this.centerX, 390);
  }

  drawStageClear(renderer: Renderer, session: Session) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("STAGE CLEAR", this.centerX, 280);

    ctx.font = "18px monospace";
    ctx.fillText(`SCORE: ${session.score}`, this.centerX, 320);
    ctx.fillText("Press Enter for Menu", this.centerX, 390);
  }

  drawModeSelect(renderer: Renderer, modeId: GameModeId) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SELECT MODE", this.centerX, 200);

    let i = 0;
    for (const mode of MODES) {
      const offset =  28 * i;
      ctx.font = "18px monospace";
      ctx.fillStyle = "#fff";
      if (mode === modeId) {
        ctx.font = "bold 18px monospace";
        ctx.fillStyle = "red";
      }
      ctx.fillText(mode.toUpperCase(), this.centerX, 230 + offset);
      i++;
    }

    const mapper: Record<GameModeId, string> = {
      'arcade': 'Default 4 lives, 3 bombs, 3 continues',
      'practice': '∞ lives/bombs, no score',
      'bossrush': '1 live, 2 bombs, 1 continue, 2× score',
      'scoreattack': '1 live, 2 bombs, 2× score',
    }

    ctx.font = "18px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText(`${mapper[modeId]}`, this.centerX, 360);
    ctx.fillText("Press Enter to start", this.centerX, 390);
  }
}

export default UI;