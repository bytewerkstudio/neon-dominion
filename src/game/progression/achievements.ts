import type { MissionDefinition } from "../content/missionTypes";
import { upgradeCatalog } from "./upgrades";
import type { SaveGame } from "../save/saveGame";

export interface CampaignStats {
  completedMissions: number;
  totalMissions: number;
  totalStars: number;
  maxStars: number;
  totalCreditsEarned: number;
  unlockedUpgrades: number;
  challengeVictories: number;
  challengeBestStreak: number;
}

export interface AchievementDefinition {
  id: string;
  titleKey: string;
  descriptionKey: string;
  isUnlocked: (stats: CampaignStats) => boolean;
}

export const achievementCatalog: AchievementDefinition[] = [
  {
    id: "first-capture",
    titleKey: "achievement.firstCapture.title",
    descriptionKey: "achievement.firstCapture.description",
    isUnlocked: (stats) => stats.completedMissions >= 1
  },
  {
    id: "sector-secured",
    titleKey: "achievement.sectorSecured.title",
    descriptionKey: "achievement.sectorSecured.description",
    isUnlocked: (stats) => stats.completedMissions >= 4
  },
  {
    id: "dominion-breaker",
    titleKey: "achievement.dominionBreaker.title",
    descriptionKey: "achievement.dominionBreaker.description",
    isUnlocked: (stats) => stats.completedMissions >= stats.totalMissions
  },
  {
    id: "star-command",
    titleKey: "achievement.starCommand.title",
    descriptionKey: "achievement.starCommand.description",
    isUnlocked: (stats) => stats.totalStars >= 24
  },
  {
    id: "upgrade-engineer",
    titleKey: "achievement.upgradeEngineer.title",
    descriptionKey: "achievement.upgradeEngineer.description",
    isUnlocked: (stats) => stats.unlockedUpgrades >= upgradeCatalog.length
  },
  {
    id: "challenge-victor",
    titleKey: "achievement.challengeVictor.title",
    descriptionKey: "achievement.challengeVictor.description",
    isUnlocked: (stats) => stats.challengeVictories >= 1
  }
];

export function getCampaignStats(catalog: MissionDefinition[], save: SaveGame): CampaignStats {
  const completed = catalog
    .map((mission) => save.completedMissions[mission.id])
    .filter((missionCompletion) => Boolean(missionCompletion));

  return {
    completedMissions: completed.length,
    totalMissions: catalog.length,
    totalStars: completed.reduce((total, mission) => total + mission.bestRating, 0),
    maxStars: catalog.length * 3,
    totalCreditsEarned: completed.reduce((total, mission) => total + mission.creditsEarned, 0),
    unlockedUpgrades: save.unlockedUpgrades.length,
    challengeVictories: save.challengeStats.totalVictories,
    challengeBestStreak: save.challengeStats.bestWinStreak
  };
}

export function getUnlockedAchievementIds(catalog: MissionDefinition[], save: SaveGame): string[] {
  const stats = getCampaignStats(catalog, save);

  return achievementCatalog.filter((achievement) => achievement.isUnlocked(stats)).map((achievement) => achievement.id);
}
