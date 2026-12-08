import type Renderer from "../core/Renderer";
import { CANVAS_H, CANVAS_W } from "../core/Types";
import { MODES, type GameModeId } from "../gamemode/GameMode";
import type { HighScoreEntry } from "../save/Save";
import type Session from "../session/Session";


class UI {
  private readonly centerX = CANVAS_W / 2;

  drawHUD(renderer: Renderer, session: Session, bestScore = 0, muted = false) {
    const ctx = renderer.Context;

    const padding = 8;
    ctx.fillStyle = "#fff";
    ctx.font = "16px monospace";
    ctx.textAlign = "right";
    ctx.fillText(`SCORE ${session.score.toString().padStart(8, '0')}`, CANVAS_W - padding, 20);
    const displayHi = Math.max(bestScore, session.score);
    ctx.fillText(`HI    ${displayHi.toString().padStart(8, '0')}`, CANVAS_W - padding, 40);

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
    ctx.fillText(`GRAZE ${session.graze}`, padding, 80);

    ctx.textAlign = "right";
    ctx.font = "12px monospace";
    ctx.fillStyle = muted ? "#ff6666" : "rgba(255, 255, 255, 0.55)";
    ctx.fillText(muted ? "[M] MUTED" : "[M] SOUND", CANVAS_W - padding, CANVAS_H - padding);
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

  drawGameOver(renderer: Renderer, session: Session, isNewHighScore = false) {
    const ctx = renderer.Context;

    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", this.centerX, 260);

    if (isNewHighScore) {
      ctx.fillStyle = "#ffdd44";
      ctx.font = "18px monospace";
      ctx.fillText("NEW HIGH SCORE!", this.centerX, 290);
    }

    ctx.fillStyle = "#fff";
    ctx.font = "18px monospace";
    ctx.fillText(`SCORE ${session.score}`, this.centerX, 320);

    if (session.canContinue()) {
      const remaining = session.remainingContinues();
      const label = Number.isFinite(remaining) ? `${remaining} left` : '∞';
      ctx.fillText(`Press Enter to Continue (${label})`, this.centerX, 360);
      ctx.fillText("Press Esc to End Run", this.centerX, 390);
    } else {
      ctx.fillText("Press Enter to Continue", this.centerX, 360);
    }
  }

  drawTitle(renderer: Renderer, bestScore = 0, muted = false, topScores: HighScoreEntry[] = []) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("R A I D E E N", this.centerX, 130);

    ctx.font = "16px monospace";
    ctx.fillStyle = "#ffdd44";
    ctx.fillText(`HI-SCORE ${bestScore.toString().padStart(8, '0')}`, this.centerX, 168);

    this.drawLeaderboard(ctx, "ARCADE TOP 5", topScores, 215);

    ctx.fillStyle = "#fff";
    ctx.font = "18px monospace";
    ctx.fillText("Press Enter to start", this.centerX, 420);

    ctx.font = "14px monospace";
    ctx.fillStyle = "#aaa";
    ctx.fillText(`[M] Sound: ${muted ? "OFF" : "ON"}`, this.centerX, 455);
  }

  drawStageClear(renderer: Renderer, session: Session, isNewHighScore = false) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("STAGE CLEAR", this.centerX, 260);

    if (isNewHighScore) {
      ctx.fillStyle = "#ffdd44";
      ctx.font = "18px monospace";
      ctx.fillText("NEW HIGH SCORE!", this.centerX, 295);
    }

    ctx.fillStyle = "#fff";
    ctx.font = "18px monospace";
    ctx.fillText(`SCORE: ${session.score}`, this.centerX, 325);
    ctx.fillText(`GRAZE: ${session.graze}`, this.centerX, 355);
    ctx.fillText("Press Enter to Continue", this.centerX, 405);
  }

  drawModeSelect(renderer: Renderer, modeId: GameModeId, topScores: HighScoreEntry[] = []) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#fff";
    ctx.font = "32px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SELECT MODE", this.centerX, 100);

    let i = 0;
    for (const mode of MODES) {
      const offset = 28 * i;
      ctx.font = "18px monospace";
      ctx.fillStyle = "#fff";
      if (mode === modeId) {
        ctx.font = "bold 18px monospace";
        ctx.fillStyle = "red";
      }
      ctx.fillText(mode.toUpperCase(), this.centerX, 140 + offset);
      i++;
    }

    const mapper: Record<GameModeId, string> = {
      'arcade': 'Default 4 lives, 3 bombs, 3 continues',
      'practice': '∞ lives/bombs, no score',
      'bossrush': '1 life, 2 bombs, 1 continue, 2× score',
      'scoreattack': '1 life, 2 bombs, 2× score',
    }

    ctx.font = "16px monospace";
    ctx.fillStyle = "#ddd";
    ctx.fillText(`${mapper[modeId]}`, this.centerX, 265);

    if (modeId !== "practice") {
      this.drawLeaderboard(ctx, `${modeId.toUpperCase()} TOP 5`, topScores, 310);
    }

    ctx.font = "18px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText("Press Enter to start  |  Esc Back", this.centerX, 515);
  }

  drawHighScoreEntry(renderer: Renderer, session: Session, initials: string[], cursor: number) {
    const ctx = renderer.Context;

    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "#ffdd44";
    ctx.font = "28px monospace";
    ctx.textAlign = "center";
    ctx.fillText("HIGH SCORE!", this.centerX, 170);

    ctx.fillStyle = "#fff";
    ctx.font = "18px monospace";
    ctx.fillText(`SCORE ${session.score.toString().padStart(8, '0')}`, this.centerX, 215);
    ctx.fillText("ENTER INITIALS", this.centerX, 265);

    const spacing = 54;
    const startX = this.centerX - spacing;
    for (let i = 0; i < 3; i++) {
      const x = startX + i * spacing;
      const active = i === cursor;

      ctx.strokeStyle = active ? "#ffdd44" : "#666";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 20, 290, 40, 52);

      ctx.fillStyle = active ? "#ffdd44" : "#fff";
      ctx.font = "28px monospace";
      ctx.fillText(initials[i] ?? "A", x, 326);

      if (active) {
        ctx.font = "14px monospace";
        ctx.fillText("▲", x, 282);
        ctx.fillText("▼", x, 360);
      }
    }

    ctx.fillStyle = "#aaa";
    ctx.font = "14px monospace";
    ctx.fillText("←/→ Slot   ↑/↓ Letter   Enter Save", this.centerX, 420);
    ctx.fillText("Esc Skip", this.centerX, 448);
  }

  private drawLeaderboard(
    ctx: CanvasRenderingContext2D,
    heading: string,
    scores: HighScoreEntry[],
    startY: number,
  ) {
    ctx.textAlign = "center";
    ctx.font = "15px monospace";
    ctx.fillStyle = "#88ccff";
    ctx.fillText(heading, this.centerX, startY);

    ctx.font = "14px monospace";
    if (scores.length === 0) {
      ctx.fillStyle = "#777";
      ctx.fillText("NO SCORES YET", this.centerX, startY + 28);
      return;
    }

    scores.forEach((entry, idx) => {
      const rank = `${idx + 1}.`;
      const pts = entry.score.toString().padStart(8, '0');
      const stg = `STG ${entry.stage}`;
      ctx.fillStyle = idx === 0 ? "#ffdd44" : "#ddd";
      ctx.fillText(`${rank} ${entry.name}  ${pts}  ${stg}`, this.centerX, startY + 28 + idx * 24);
    });
  }
}

export default UI;