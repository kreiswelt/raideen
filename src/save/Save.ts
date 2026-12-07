import { MODES, type GameModeId } from "../gamemode/GameMode";

export interface HighScoreEntry {
  name: string;
  score: number;
  stage: number;
  date: string;
}

export interface GameSettings {
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

export interface SaveData {
  highScores: Record<GameModeId, HighScoreEntry[]>;
  settings: GameSettings;
  unlockedStages: number;
}

const STORAGE_KEY = "raideen_save_v1";
const MAX_HIGH_SCORES = 5;

const createDefaultHighScores = (): Record<GameModeId, HighScoreEntry[]> => ({
  arcade: [],
  practice: [],
  bossrush: [],
  scoreattack: [],
});

const createDefaultSave = (): SaveData => ({
  highScores: createDefaultHighScores(),
  settings: {
    muted: false,
    sfxVolume: 0.5,
    bgmVolume: 0.3,
  },
  unlockedStages: 1,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseHighScoreEntry = (value: unknown): HighScoreEntry | null => {
  if (!isRecord(value)) return null;
  if (
    typeof value.name !== "string" ||
    typeof value.score !== "number" ||
    !Number.isFinite(value.score) ||
    typeof value.stage !== "number" ||
    !Number.isFinite(value.stage) ||
    typeof value.date !== "string"
  ) {
    return null;
  }
  return {
    name: value.name,
    score: Math.max(0, Math.floor(value.score)),
    stage: Math.max(1, Math.floor(value.stage)),
    date: value.date,
  };
};

class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  load(): SaveData {
    const defaults = createDefaultSave();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;

      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) return defaults;

      if (isRecord(parsed.highScores)) {
        for (const mode of MODES) {
          const list = parsed.highScores[mode];
          if (Array.isArray(list)) {
            defaults.highScores[mode] = list
              .map(parseHighScoreEntry)
              .filter((entry): entry is HighScoreEntry => entry !== null)
              .sort((a, b) => b.score - a.score)
              .slice(0, MAX_HIGH_SCORES);
          }
        }
      }

      if (isRecord(parsed.settings)) {
        if (typeof parsed.settings.muted === "boolean") {
          defaults.settings.muted = parsed.settings.muted;
        }
        if (typeof parsed.settings.sfxVolume === "number" && Number.isFinite(parsed.settings.sfxVolume)) {
          defaults.settings.sfxVolume = Math.max(0, Math.min(1, parsed.settings.sfxVolume));
        }
        if (typeof parsed.settings.bgmVolume === "number" && Number.isFinite(parsed.settings.bgmVolume)) {
          defaults.settings.bgmVolume = Math.max(0, Math.min(1, parsed.settings.bgmVolume));
        }
      }

      if (typeof parsed.unlockedStages === "number" && Number.isFinite(parsed.unlockedStages)) {
        defaults.unlockedStages = Math.max(1, Math.floor(parsed.unlockedStages));
      }

      return defaults;
    } catch {
      return defaults;
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  getSettings(): GameSettings {
    return { ...this.data.settings };
  }

  updateSettings(patch: Partial<GameSettings>): GameSettings {
    this.data.settings = {
      ...this.data.settings,
      ...patch,
    };
    this.persist();
    return this.getSettings();
  }

  getTopScores(modeId: GameModeId): HighScoreEntry[] {
    return this.data.highScores[modeId].map((entry) => ({ ...entry }));
  }

  getBestScore(modeId: GameModeId): number {
    return this.data.highScores[modeId][0]?.score ?? 0;
  }

  qualifiesForTopScores(modeId: GameModeId, score: number): boolean {
    if (score <= 0 || modeId === "practice") return false;
    const list = this.data.highScores[modeId];
    if (list.length < MAX_HIGH_SCORES) return true;
    return score > list[list.length - 1].score;
  }

  recordScore(modeId: GameModeId, score: number, stage: number, name = "PLY"): boolean {
    if (score <= 0 || modeId === "practice") return false;

    const prevBest = this.getBestScore(modeId);
    const entry: HighScoreEntry = {
      name: name.slice(0, 3).toUpperCase() || "PLY",
      score: Math.floor(score),
      stage: Math.max(1, Math.floor(stage)),
      date: new Date().toISOString(),
    };

    const updated = [...this.data.highScores[modeId], entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_HIGH_SCORES);

    this.data.highScores[modeId] = updated;
    this.persist();
    return entry.score > prevBest;
  }

  getUnlockedStages(): number {
    return this.data.unlockedStages;
  }

  unlockStage(stageNumber: number): void {
    const normalized = Math.max(1, Math.floor(stageNumber));
    if (normalized > this.data.unlockedStages) {
      this.data.unlockedStages = normalized;
      this.persist();
    }
  }
}

export default SaveManager;
