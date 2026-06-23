import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { getChallengeMission, isChallengeUnlocked, recordChallengeRun } from "../../src/game/progression/challengeMode";
import { createDefaultSave, deserializeSave, markMissionComplete } from "../../src/game/save/saveGame";

function completeCampaign() {
  const save = createDefaultSave();

  for (const mission of missionCatalog) {
    markMissionComplete(save, mission.id, {
      rating: mission.difficulty % 2 === 0 ? 2 : 3,
      elapsedMs: 90000 + mission.difficulty * 30000,
      creditsEarned: mission.reward.credits
    });
  }

  return save;
}

describe("challenge mode progression", () => {
  it("unlocks only after every vertical-slice mission is complete", () => {
    const freshSave = createDefaultSave();
    const completeSave = completeCampaign();

    expect(isChallengeUnlocked(missionCatalog, freshSave)).toBe(false);
    expect(isChallengeUnlocked(missionCatalog, completeSave)).toBe(true);
  });

  it("uses the final campaign mission as the current challenge arena", () => {
    expect(getChallengeMission(missionCatalog).id).toBe("m30-bytewerk-dominion");
  });

  it("records challenge victories and improves the best win streak", () => {
    const save = completeCampaign();

    recordChallengeRun(save, "won");
    recordChallengeRun(save, "won");

    expect(save.challengeStats).toMatchObject({
      totalAttempts: 2,
      totalVictories: 2,
      currentWinStreak: 2,
      bestWinStreak: 2
    });
  });

  it("records challenge defeats without erasing the best win streak", () => {
    const save = completeCampaign();

    recordChallengeRun(save, "won");
    recordChallengeRun(save, "won");
    recordChallengeRun(save, "lost");

    expect(save.challengeStats).toMatchObject({
      totalAttempts: 3,
      totalVictories: 2,
      currentWinStreak: 0,
      bestWinStreak: 2
    });
  });

  it("migrates older saves that only had basic challenge counters", () => {
    const save = deserializeSave(
      JSON.stringify({
        version: 1,
        completedMissions: {},
        unlockedUpgrades: ["overdrive"],
        settings: { language: "de", musicVolume: 0.5, sfxVolume: 0.5, reducedMotion: false },
        challengeStats: { bestWinStreak: 4, totalVictories: 7 }
      })
    );

    expect(save.challengeStats).toMatchObject({
      totalAttempts: 7,
      totalVictories: 7,
      currentWinStreak: 0,
      bestWinStreak: 4
    });
  });
});
