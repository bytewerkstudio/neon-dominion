import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { achievementCatalog, getCampaignStats, getUnlockedAchievementIds } from "../../src/game/progression/achievements";
import { upgradeCatalog } from "../../src/game/progression/upgrades";
import { createDefaultSave, markMissionComplete } from "../../src/game/save/saveGame";

function completeMissions(count: number) {
  const save = createDefaultSave();

  for (const mission of missionCatalog.slice(0, count)) {
    markMissionComplete(save, mission.id, {
      rating: mission.difficulty % 3 === 0 ? 2 : 3,
      elapsedMs: 120000 + mission.difficulty * 1000,
      creditsEarned: mission.reward.credits
    });
  }

  return save;
}

describe("achievement progression", () => {
  it("summarizes local campaign stats from save data", () => {
    const save = completeMissions(3);

    expect(getCampaignStats(missionCatalog, save)).toMatchObject({
      completedMissions: 3,
      totalMissions: missionCatalog.length,
      totalStars: 8,
      maxStars: missionCatalog.length * 3,
      totalCreditsEarned: 500,
      unlockedUpgrades: 1,
      challengeVictories: 0,
      challengeBestStreak: 0
    });
  });

  it("unlocks achievements from campaign, upgrades, and challenge progress", () => {
    const save = completeMissions(missionCatalog.length);
    save.unlockedUpgrades = upgradeCatalog.map((upgrade) => upgrade.id);
    save.challengeStats.totalVictories = 1;
    save.challengeStats.bestWinStreak = 2;

    expect(getUnlockedAchievementIds(missionCatalog, save)).toEqual([
      "first-capture",
      "sector-secured",
      "dominion-breaker",
      "star-command",
      "upgrade-engineer",
      "challenge-victor"
    ]);
  });

  it("requires every current upgrade branch for the upgrade engineer achievement", () => {
    const save = completeMissions(missionCatalog.length);
    save.unlockedUpgrades = upgradeCatalog.filter((upgrade) => upgrade.id !== "capture-splice").map((upgrade) => upgrade.id);

    expect(getUnlockedAchievementIds(missionCatalog, save)).not.toContain("upgrade-engineer");
  });

  it("keeps achievement entries localized and visible in the progress hub", () => {
    expect(achievementCatalog).toHaveLength(6);
    for (const achievement of achievementCatalog) {
      expect(achievement.titleKey).toMatch(/^achievement\./);
      expect(achievement.descriptionKey).toMatch(/^achievement\./);
    }
  });
});
