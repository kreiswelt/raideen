import type { GameSettings } from "../save/Save";

export type SfxId =
  | "shot"
  | "bomb"
  | "explosion"
  | "bossExplosion"
  | "powerup"
  | "extend"
  | "bossWarning"
  | "playerHit"
  | "graze"
  | "menuMove"
  | "menuConfirm";

export type BgmTrack = "stage1" | "boss";

const STAGE1_BASS = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
const STAGE1_LEAD = [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25];
const BOSS_BASS = [98, 98, 116.54, 130.81, 98, 98, 146.83, 130.81];
const BOSS_LEAD = [392, 466.16, 523.25, 466.16, 587.33, 523.25, 466.16, 392];

class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.5;
  private bgmVolume = 0.3;

  private currentBgm: BgmTrack | null = null;
  private bgmTimer: number | null = null;
  private bgmPaused = false;
  private bgmStep = 0;
  private lastShotTime = 0;
  private lastGrazeTime = 0;

  applySettings(settings: GameSettings): void {
    this.muted = settings.muted;
    this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, settings.bgmVolume));
    if (this.muted) {
      this.clearBgmTimer();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.clearBgmTimer();
    } else if (this.currentBgm && !this.bgmPaused) {
      this.startBgmLoop(this.currentBgm);
    }
    return this.muted;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
  }

  playSfx(sfx: SfxId): void {
    if (this.muted || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const vol = this.sfxVolume;

    switch (sfx) {
      case "shot":
        if (now - this.lastShotTime < 0.045) return;
        this.lastShotTime = now;
        this.playTone(ctx, "square", 880, 320, 0.055, vol * 0.14, now);
        break;
      case "powerup":
        this.playTone(ctx, "triangle", 523.25, 523.25, 0.07, vol * 0.25, now);
        this.playTone(ctx, "triangle", 659.25, 659.25, 0.07, vol * 0.25, now + 0.06);
        this.playTone(ctx, "triangle", 783.99, 783.99, 0.1, vol * 0.28, now + 0.12);
        break;
      case "extend":
        this.playTone(ctx, "square", 523.25, 523.25, 0.08, vol * 0.22, now);
        this.playTone(ctx, "square", 659.25, 659.25, 0.08, vol * 0.22, now + 0.08);
        this.playTone(ctx, "square", 783.99, 783.99, 0.08, vol * 0.22, now + 0.16);
        this.playTone(ctx, "square", 1046.5, 1046.5, 0.18, vol * 0.26, now + 0.24);
        break;
      case "explosion":
        this.playNoise(ctx, 0.18, 900, vol * 0.35, now);
        this.playTone(ctx, "sawtooth", 140, 45, 0.18, vol * 0.25, now);
        break;
      case "bossExplosion":
        this.playNoise(ctx, 0.65, 700, vol * 0.55, now);
        this.playTone(ctx, "sawtooth", 120, 30, 0.6, vol * 0.4, now);
        break;
      case "bomb":
        this.playNoise(ctx, 0.75, 1200, vol * 0.6, now);
        this.playTone(ctx, "sawtooth", 240, 35, 0.7, vol * 0.45, now);
        break;
      case "playerHit":
        this.playNoise(ctx, 0.35, 1100, vol * 0.45, now);
        this.playTone(ctx, "sawtooth", 300, 60, 0.35, vol * 0.35, now);
        break;
      case "graze":
        if (now - this.lastGrazeTime < 0.05) return;
        this.lastGrazeTime = now;
        this.playTone(ctx, "sine", 1400, 1800, 0.035, vol * 0.16, now);
        break;
      case "bossWarning":
        for (let i = 0; i < 3; i++) {
          const offset = now + i * 0.22;
          this.playTone(ctx, "sawtooth", 620, 440, 0.14, vol * 0.28, offset);
        }
        break;
      case "menuMove":
        this.playTone(ctx, "triangle", 440, 520, 0.04, vol * 0.18, now);
        break;
      case "menuConfirm":
        this.playTone(ctx, "triangle", 520, 780, 0.09, vol * 0.24, now);
        break;
    }
  }

  playBgm(track: BgmTrack): void {
    this.bgmPaused = false;
    if (this.currentBgm === track && this.bgmTimer !== null) return;
    this.currentBgm = track;
    this.bgmStep = 0;
    this.clearBgmTimer();
    if (!this.muted) {
      this.startBgmLoop(track);
    }
  }

  pauseBgm(): void {
    this.bgmPaused = true;
    this.clearBgmTimer();
  }

  resumeBgm(): void {
    this.bgmPaused = false;
    if (!this.muted && this.currentBgm && this.bgmTimer === null) {
      this.startBgmLoop(this.currentBgm);
    }
  }

  stopBgm(): void {
    this.currentBgm = null;
    this.bgmPaused = false;
    this.bgmStep = 0;
    this.clearBgmTimer();
  }

  private startBgmLoop(track: BgmTrack): void {
    const stepMs = track === "boss" ? 130 : 170;
    this.tickBgm(track);
    this.bgmTimer = window.setInterval(() => {
      this.tickBgm(track);
    }, stepMs);
  }

  private clearBgmTimer(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private tickBgm(track: BgmTrack): void {
    if (this.muted || this.bgmVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const bassNotes = track === "boss" ? BOSS_BASS : STAGE1_BASS;
    const leadNotes = track === "boss" ? BOSS_LEAD : STAGE1_LEAD;
    const idx = this.bgmStep % bassNotes.length;
    const now = ctx.currentTime;
    const dur = track === "boss" ? 0.11 : 0.14;

    const bass = bassNotes[idx];
    if (bass > 0) {
      this.playTone(ctx, "triangle", bass, bass * 0.98, dur, this.bgmVolume * 0.28, now);
    }

    const lead = leadNotes[idx];
    if (lead > 0) {
      this.playTone(ctx, "square", lead, lead, dur * 0.85, this.bgmVolume * 0.11, now);
    }

    this.bgmStep++;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.8);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
    startTime: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(Math.max(0.0001, peakGain), startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playNoise(
    ctx: AudioContext,
    duration: number,
    cutoffHz: number,
    peakGain: number,
    startTime: number,
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, startTime);
    filter.frequency.exponentialRampToValueAtTime(120, startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, peakGain), startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }
}

export default AudioManager;
