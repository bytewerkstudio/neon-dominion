import type { LanguageCode } from "../content/missionTypes";

export interface CompletedMission {
  bestRating: number;
  bestElapsedMs: number;
  creditsEarned: number;
  completedAt: string;
}

export interface SaveSettings {
  language: LanguageCode;
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
}

export interface SaveGame {
  version: 1;
  completedMissions: Record<string, CompletedMission>;
  unlockedUpgrades: string[];
  settings: SaveSettings;
  challengeStats: {
    totalAttempts: number;
    bestWinStreak: number;
    currentWinStreak: number;
    totalVictories: number;
  };
}

export interface MissionCompletionResult {
  rating: number;
  elapsedMs: number;
  creditsEarned: number;
}

const defaultSettings: SaveSettings = {
  language: "de",
  musicVolume: 0.65,
  sfxVolume: 0.7,
  reducedMotion: false
};

export function createDefaultSave(): SaveGame {
  return {
    version: 1,
    completedMissions: {},
    unlockedUpgrades: ["overdrive"],
    settings: { ...defaultSettings },
    challengeStats: {
      totalAttempts: 0,
      bestWinStreak: 0,
      currentWinStreak: 0,
      totalVictories: 0
    }
  };
}

export function markMissionComplete(save: SaveGame, missionId: string, result: MissionCompletionResult): void {
  const previous = save.completedMissions[missionId];

  save.completedMissions[missionId] = {
    bestRating: Math.max(previous?.bestRating ?? 0, result.rating),
    bestElapsedMs: Math.min(previous?.bestElapsedMs ?? Number.POSITIVE_INFINITY, result.elapsedMs),
    creditsEarned: Math.max(previous?.creditsEarned ?? 0, result.creditsEarned),
    completedAt: previous?.completedAt ?? new Date().toISOString()
  };
}

export function applySettings(save: SaveGame, settings: Partial<SaveSettings>): void {
  save.settings = {
    ...save.settings,
    ...settings,
    musicVolume: clampVolume(settings.musicVolume ?? save.settings.musicVolume),
    sfxVolume: clampVolume(settings.sfxVolume ?? save.settings.sfxVolume)
  };
}

export function serializeSave(save: SaveGame): string {
  return JSON.stringify(save);
}

export function deserializeSave(raw: string | null | undefined): SaveGame {
  if (!raw) {
    return createDefaultSave();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SaveGame>;
    const defaults = createDefaultSave();

    const challengeStats = {
      ...defaults.challengeStats,
      ...(parsed.challengeStats ?? {})
    };

    challengeStats.totalAttempts = Math.max(challengeStats.totalAttempts, challengeStats.totalVictories);
    challengeStats.currentWinStreak = Math.max(0, challengeStats.currentWinStreak);
    challengeStats.bestWinStreak = Math.max(challengeStats.bestWinStreak, challengeStats.currentWinStreak);

    return {
      version: 1,
      completedMissions: parsed.completedMissions ?? defaults.completedMissions,
      unlockedUpgrades: parsed.unlockedUpgrades?.length ? parsed.unlockedUpgrades : defaults.unlockedUpgrades,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {})
      },
      challengeStats
    };
  } catch {
    return createDefaultSave();
  }
}

function clampVolume(value: number): number {
  return Math.max(0, Math.min(1, value));
}
