import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";

describe("mission catalog", () => {
  it("ships the complete campaign build with thirty unique campaign missions", () => {
    expect(missionCatalog).toHaveLength(30);
    expect(new Set(missionCatalog.map((mission) => mission.id)).size).toBe(30);
    expect(missionCatalog.map((mission) => mission.id)).toEqual([
      "m01-gridfall",
      "m02-split-signal",
      "m03-overdrive",
      "m04-crossfire",
      "m05-blackout-spire",
      "m06-storm-ring",
      "m07-twin-reactors",
      "m08-dominion-crown",
      "m09-void-bridge",
      "m10-orbital-lock",
      "m11-signal-cascade",
      "m12-bytewerk-siege",
      "m13-quantum-split",
      "m14-reactor-maze",
      "m15-neon-throne",
      "m16-citadel-arc",
      "m17-obsidian-relay",
      "m18-dominion-nexus",
      "m19-helix-foundry",
      "m20-eclipse-array",
      "m21-omega-dominion",
      "m22-singularity-breach",
      "m23-aurora-crucible",
      "m24-bytewerk-ascendant",
      "m25-vortex-obelisk",
      "m26-radiant-lockdown",
      "m27-dominion-apex",
      "m28-zenith-fracture",
      "m29-neon-singularity",
      "m30-bytewerk-dominion"
    ]);
  });

  it("adds late-slice missions with higher rewards and threat levels", () => {
    expect(missionCatalog.slice(3).map((mission) => [mission.id, mission.difficulty, mission.reward.credits])).toEqual([
      ["m04-crossfire", 4, 260],
      ["m05-blackout-spire", 5, 320],
      ["m06-storm-ring", 6, 380],
      ["m07-twin-reactors", 7, 440],
      ["m08-dominion-crown", 8, 520],
      ["m09-void-bridge", 9, 600],
      ["m10-orbital-lock", 10, 680],
      ["m11-signal-cascade", 11, 760],
      ["m12-bytewerk-siege", 12, 860],
      ["m13-quantum-split", 13, 960],
      ["m14-reactor-maze", 14, 1080],
      ["m15-neon-throne", 15, 1220],
      ["m16-citadel-arc", 16, 1380],
      ["m17-obsidian-relay", 17, 1540],
      ["m18-dominion-nexus", 18, 1720],
      ["m19-helix-foundry", 19, 1920],
      ["m20-eclipse-array", 20, 2140],
      ["m21-omega-dominion", 21, 2380],
      ["m22-singularity-breach", 22, 2640],
      ["m23-aurora-crucible", 23, 2920],
      ["m24-bytewerk-ascendant", 24, 3220],
      ["m25-vortex-obelisk", 25, 3540],
      ["m26-radiant-lockdown", 26, 3880],
      ["m27-dominion-apex", 27, 4240],
      ["m28-zenith-fracture", 28, 4620],
      ["m29-neon-singularity", 29, 5020],
      ["m30-bytewerk-dominion", 30, 5500]
    ]);
  });

  it("gives late-campaign missions larger tactical maps", () => {
    for (const mission of missionCatalog.slice(8)) {
      expect(mission.towers.length).toBeGreaterThanOrEqual(10);
      expect(mission.links.length).toBeGreaterThanOrEqual(12);
    }
  });

  it("keeps links valid and every mission winnable by capture-all objective", () => {
    for (const mission of missionCatalog) {
      const towerIds = new Set(mission.towers.map((tower) => tower.id));

      expect(mission.objective.type).toBe("captureAllHostile");
      expect(mission.towers.some((tower) => tower.owner === "player")).toBe(true);
      expect(mission.towers.some((tower) => tower.owner === "enemy")).toBe(true);

      for (const link of mission.links) {
        expect(towerIds.has(link.from)).toBe(true);
        expect(towerIds.has(link.to)).toBe(true);
        expect(link.from).not.toBe(link.to);
      }
    }
  });
});
