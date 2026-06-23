import type { MissionDefinition } from "../content/missionTypes";
import type { SaveGame } from "../save/saveGame";

export type MissionProgressState = "locked" | "available" | "completed";

export function isMissionUnlocked(catalog: MissionDefinition[], missionId: string, save: SaveGame): boolean {
  const missionIndex = catalog.findIndex((mission) => mission.id === missionId);

  if (missionIndex === -1) {
    return false;
  }
  if (missionIndex === 0) {
    return true;
  }

  return Boolean(save.completedMissions[catalog[missionIndex - 1].id]);
}

export function getMissionProgressState(catalog: MissionDefinition[], missionId: string, save: SaveGame): MissionProgressState {
  if (save.completedMissions[missionId]) {
    return "completed";
  }

  return isMissionUnlocked(catalog, missionId, save) ? "available" : "locked";
}

export function getFirstIncompleteMission(catalog: MissionDefinition[], save: SaveGame): MissionDefinition {
  const firstIncomplete = catalog.find((mission) => !save.completedMissions[mission.id] && isMissionUnlocked(catalog, mission.id, save));

  return firstIncomplete ?? catalog[catalog.length - 1];
}
