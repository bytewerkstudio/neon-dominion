import { describe, expect, it } from "vitest";
import { createGameState, dispatchEnergy, stepSimulation } from "../../src/game/simulation/gameState";
import type { MissionDefinition } from "../../src/game/content/missionTypes";

const mission: MissionDefinition = {
  id: "test-grid",
  titleKey: "mission.test.title",
  briefingKey: "mission.test.briefing",
  difficulty: 1,
  reward: { credits: 75 },
  objective: { type: "captureAllHostile" },
  aiProfile: { aggression: 1, intervalMs: 900, packetRatio: 0.45 },
  towers: [
    { id: "alpha", kind: "core", owner: "player", x: 120, y: 160, energy: 70, capacity: 120, generation: 8 },
    { id: "relay", kind: "relay", owner: "neutral", x: 340, y: 160, energy: 10, capacity: 90, generation: 4 },
    { id: "omega", kind: "core", owner: "enemy", x: 560, y: 160, energy: 18, capacity: 100, generation: 7 }
  ],
  links: [
    { from: "alpha", to: "relay" },
    { from: "relay", to: "omega" }
  ]
};

describe("game state simulation", () => {
  it("dispatches energy only along linked player-owned towers", () => {
    const state = createGameState(mission, "de");

    const result = dispatchEnergy(state, "alpha", "relay", 30);

    expect(result.ok).toBe(true);
    expect(state.towers.alpha.energy).toBe(40);
    expect(state.packets).toHaveLength(1);
    expect(state.packets[0]).toMatchObject({ from: "alpha", to: "relay", owner: "player", amount: 30 });
  });

  it("captures a hostile tower when arriving player energy overwhelms its shield", () => {
    const state = createGameState(mission, "de");
    state.towers.relay.owner = "player";
    state.towers.relay.energy = 80;

    dispatchEnergy(state, "relay", "omega", 60);
    stepSimulation(state, 2600);

    expect(state.towers.omega.owner).toBe("player");
    expect(state.towers.omega.energy).toBeGreaterThan(0);
    expect(state.status).toBe("won");
  });

  it("lets the enemy AI pressure connected non-enemy towers", () => {
    const state = createGameState(mission, "de");
    state.towers.omega.energy = 80;

    stepSimulation(state, 950);

    expect(state.packets.some((packet) => packet.owner === "enemy" && packet.from === "omega")).toBe(true);
  });

  it("marks the mission lost when no player towers remain", () => {
    const state = createGameState(mission, "de");
    state.towers.alpha.owner = "enemy";

    stepSimulation(state, 100);

    expect(state.status).toBe("lost");
  });
});
