import type { MissionDefinition } from "../content/missionTypes";
import type { MissionStatus } from "../simulation/gameState";
import type { SaveGame } from "../save/saveGame";

export function isChallengeUnlocked(catalog: MissionDefinition[], save: SaveGame): boolean {
  return catalog.length > 0 && catalog.every((mission) => Boolean(save.completedMissions[mission.id]));
}

export function getChallengeMission(catalog: MissionDefinition[]): MissionDefinition {
  const challengeMission = catalog[catalog.length - 1];
  if (!challengeMission) {
    throw new Error("Challenge mode requires at least one mission.");
  }
  return challengeMission;
}

export function recordChallengeRun(save: SaveGame, status: MissionStatus): void {
  if (status === "playing") {
    return;
  }

  save.challengeStats.totalAttempts += 1;

  if (status === "won") {
    save.challengeStats.totalVictories += 1;
    save.challengeStats.currentWinStreak += 1;
    save.challengeStats.bestWinStreak = Math.max(save.challengeStats.bestWinStreak, save.challengeStats.currentWinStreak);
    return;
  }

  save.challengeStats.currentWinStreak = 0;
}
