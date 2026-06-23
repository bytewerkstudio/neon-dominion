import { describe, expect, it } from "vitest";
import { applySettings, createDefaultSave, deserializeSave, markMissionComplete, serializeSave } from "../../src/game/save/saveGame";

describe("save game data", () => {
  it("starts in German with no completed missions", () => {
    const save = createDefaultSave();

    expect(save.settings.language).toBe("de");
    expect(save.completedMissions).toEqual({});
    expect(save.unlockedUpgrades).toContain("overdrive");
  });

  it("records mission completion and preserves the best rating", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 2, elapsedMs: 130000, creditsEarned: 120 });
    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 118000, creditsEarned: 120 });
    markMissionComplete(save, "m01-gridfall", { rating: 1, elapsedMs: 160000, creditsEarned: 120 });

    expect(save.completedMissions["m01-gridfall"]).toMatchObject({
      bestRating: 3,
      bestElapsedMs: 118000,
      creditsEarned: 120
    });
  });

  it("serializes and migrates missing settings safely", () => {
    const save = createDefaultSave();
    applySettings(save, { language: "en", musicVolume: 0.25 });

    const restored = deserializeSave(serializeSave(save));

    expect(restored.settings).toMatchObject({
      language: "en",
      musicVolume: 0.25,
      sfxVolume: 0.7
    });
  });
});
