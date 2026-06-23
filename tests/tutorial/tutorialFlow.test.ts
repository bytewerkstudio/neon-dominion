import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { getTutorialPrompt } from "../../src/game/tutorial/tutorialFlow";
import type { GameplaySnapshot } from "../../src/game/phaser/gameplaySnapshot";

const baseSnapshot: GameplaySnapshot = {
  status: "playing",
  elapsedMs: 0,
  playerTowers: 1,
  enemyTowers: 1,
  neutralTowers: 2,
  playerEnergy: 82,
  selectedTowerId: null,
  overdriveCharge: 0,
  packetsInFlight: 0
};

const missionOne = missionCatalog[0];
const missionTwo = missionCatalog[1];

describe("tutorial flow", () => {
  it("asks new players to select their blue core first", () => {
    expect(getTutorialPrompt(missionOne, baseSnapshot)?.id).toBe("select-core");
  });

  it("asks players to send energy after selecting a tower", () => {
    const snapshot = { ...baseSnapshot, selectedTowerId: "byte-core" };

    expect(getTutorialPrompt(missionOne, snapshot)?.id).toBe("send-energy");
  });

  it("asks players to wait for relay capture while a packet is in flight", () => {
    const snapshot = { ...baseSnapshot, selectedTowerId: "byte-core", packetsInFlight: 1 };

    expect(getTutorialPrompt(missionOne, snapshot)?.id).toBe("capture-relay");
  });

  it("asks players to attack the hostile core after a neutral relay is captured", () => {
    const snapshot = { ...baseSnapshot, playerTowers: 2, neutralTowers: 1 };

    expect(getTutorialPrompt(missionOne, snapshot)?.id).toBe("capture-hostile");
  });

  it("does not show tutorial prompts after mission completion or outside mission one", () => {
    expect(getTutorialPrompt(missionOne, { ...baseSnapshot, status: "won", enemyTowers: 0 })).toBeNull();
    expect(getTutorialPrompt(missionTwo, baseSnapshot)).toBeNull();
  });
});
