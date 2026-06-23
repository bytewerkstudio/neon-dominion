import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { activateOverdrive, createGameState, dispatchEnergy, stepSimulation } from "../../src/game/simulation/gameState";

describe("upgrade effects in simulation", () => {
  it("boosts player-owned starting towers when capacitor boost is unlocked", () => {
    const mission = missionCatalog[0];
    const baseState = createGameState(mission, "de");
    const upgradedState = createGameState(mission, "de", ["overdrive", "capacitor-boost"]);

    expect(upgradedState.towers["byte-core"].capacity).toBeGreaterThan(baseState.towers["byte-core"].capacity);
    expect(upgradedState.towers["byte-core"].energy).toBeGreaterThan(baseState.towers["byte-core"].energy);
    expect(upgradedState.towers["hostile-core"].capacity).toBe(baseState.towers["hostile-core"].capacity);
  });

  it("raises player tower generation when reactor core is unlocked", () => {
    const mission = missionCatalog[0];
    const baseState = createGameState(mission, "de");
    const upgradedState = createGameState(mission, "de", ["reactor-core"]);

    expect(upgradedState.towers["byte-core"].generation).toBe(baseState.towers["byte-core"].generation + 2);
    expect(upgradedState.towers["hostile-core"].generation).toBe(baseState.towers["hostile-core"].generation);

    stepSimulation(baseState, 1000);
    stepSimulation(upgradedState, 1000);

    expect(upgradedState.towers["byte-core"].energy).toBeGreaterThan(baseState.towers["byte-core"].energy);
  });

  it("shortens player packet travel time when flux conduits are unlocked", () => {
    const mission = missionCatalog[0];
    const baseState = createGameState(mission, "de");
    const upgradedState = createGameState(mission, "de", ["flux-conduits"]);

    dispatchEnergy(baseState, "byte-core", "north-relay", 25);
    dispatchEnergy(upgradedState, "byte-core", "north-relay", 25);

    expect(upgradedState.packets[0].travelMs).toBeLessThan(baseState.packets[0].travelMs);
  });

  it("reinforces player towers harder when overdrive matrix is unlocked", () => {
    const mission = missionCatalog[0];
    const baseState = createGameState(mission, "de", ["overdrive"]);
    const upgradedState = createGameState(mission, "de", ["overdrive", "overdrive-matrix"]);

    baseState.towers["byte-core"].energy = 40;
    upgradedState.towers["byte-core"].energy = 40;
    baseState.overdriveCharge = 100;
    upgradedState.overdriveCharge = 100;

    expect(activateOverdrive(baseState)).toBe(true);
    expect(activateOverdrive(upgradedState)).toBe(true);
    expect(baseState.towers["byte-core"].energy).toBe(72);
    expect(upgradedState.towers["byte-core"].energy).toBe(88);
  });

  it("brings captured towers online with more energy when capture splice is unlocked", () => {
    const mission = missionCatalog[0];
    const baseState = createGameState(mission, "de");
    const upgradedState = createGameState(mission, "de", ["capture-splice"]);

    dispatchEnergy(baseState, "byte-core", "north-relay", 25);
    dispatchEnergy(upgradedState, "byte-core", "north-relay", 25);

    stepSimulation(baseState, baseState.packets[0].travelMs + 1);
    stepSimulation(upgradedState, upgradedState.packets[0].travelMs + 1);

    expect(baseState.towers["north-relay"]).toMatchObject({ owner: "player", energy: 8 });
    expect(upgradedState.towers["north-relay"]).toMatchObject({ owner: "player", energy: 22 });
  });
});
