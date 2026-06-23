import type { MissionDefinition } from "../content/missionTypes";
import type { GameplaySnapshot } from "../phaser/gameplaySnapshot";

export type TutorialPromptId = "select-core" | "send-energy" | "capture-relay" | "capture-hostile";

export interface TutorialPrompt {
  id: TutorialPromptId;
  titleKey: string;
  bodyKey: string;
  hintKey: string;
}

const tutorialPrompts: Record<TutorialPromptId, TutorialPrompt> = {
  "select-core": {
    id: "select-core",
    titleKey: "tutorial.selectCore.title",
    bodyKey: "tutorial.selectCore.body",
    hintKey: "tutorial.selectCore.hint"
  },
  "send-energy": {
    id: "send-energy",
    titleKey: "tutorial.sendEnergy.title",
    bodyKey: "tutorial.sendEnergy.body",
    hintKey: "tutorial.sendEnergy.hint"
  },
  "capture-relay": {
    id: "capture-relay",
    titleKey: "tutorial.captureRelay.title",
    bodyKey: "tutorial.captureRelay.body",
    hintKey: "tutorial.captureRelay.hint"
  },
  "capture-hostile": {
    id: "capture-hostile",
    titleKey: "tutorial.captureHostile.title",
    bodyKey: "tutorial.captureHostile.body",
    hintKey: "tutorial.captureHostile.hint"
  }
};

export function getTutorialPrompt(mission: MissionDefinition, snapshot: GameplaySnapshot): TutorialPrompt | null {
  if (mission.id !== "m01-gridfall" || snapshot.status !== "playing" || snapshot.playerTowers === 0) {
    return null;
  }

  const initialPlayerTowers = mission.towers.filter((tower) => tower.owner === "player").length;

  if (snapshot.playerTowers > initialPlayerTowers) {
    return snapshot.enemyTowers > 0 ? tutorialPrompts["capture-hostile"] : null;
  }

  if (snapshot.packetsInFlight > 0) {
    return tutorialPrompts["capture-relay"];
  }

  if (snapshot.selectedTowerId) {
    return tutorialPrompts["send-energy"];
  }

  return tutorialPrompts["select-core"];
}
