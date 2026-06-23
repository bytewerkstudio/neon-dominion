import type { MissionDefinition } from "../content/missionTypes";

export interface MissionDebrief {
  status: "won" | "lost";
  titleKey: string;
  rating: number;
  elapsedMs: number;
  creditsEarned: number;
  nextMissionId: string | null;
}

export function calculateMissionRating(elapsedMs: number, difficulty: number): number {
  const target = 105000 + difficulty * 35000;

  if (elapsedMs <= target) {
    return 3;
  }
  if (elapsedMs <= target * 1.45) {
    return 2;
  }
  return 1;
}

export function buildMissionDebrief(
  catalog: MissionDefinition[],
  mission: MissionDefinition,
  status: "won" | "lost",
  elapsedMs: number
): MissionDebrief {
  const won = status === "won";
  const currentIndex = catalog.findIndex((candidate) => candidate.id === mission.id);
  const nextMission = won && currentIndex >= 0 ? catalog[currentIndex + 1] : undefined;

  return {
    status,
    titleKey: won ? "debrief.victory.title" : "debrief.defeat.title",
    rating: won ? calculateMissionRating(elapsedMs, mission.difficulty) : 0,
    elapsedMs,
    creditsEarned: won ? mission.reward.credits : 0,
    nextMissionId: nextMission?.id ?? null
  };
}
