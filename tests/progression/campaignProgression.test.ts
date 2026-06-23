import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { getFirstIncompleteMission, getMissionProgressState, isMissionUnlocked } from "../../src/game/progression/campaignProgression";
import { createDefaultSave, markMissionComplete } from "../../src/game/save/saveGame";

function completeThrough(count: number) {
  const save = createDefaultSave();

  for (const mission of missionCatalog.slice(0, count)) {
    markMissionComplete(save, mission.id, {
      rating: mission.difficulty % 2 === 0 ? 2 : 3,
      elapsedMs: 90000 + mission.difficulty * 30000,
      creditsEarned: mission.reward.credits
    });
  }

  return save;
}

describe("campaign progression", () => {
  it("starts a new save at mission 01 and locks later missions", () => {
    const save = createDefaultSave();

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m01-gridfall");
    expect(isMissionUnlocked(missionCatalog, "m01-gridfall", save)).toBe(true);
    expect(isMissionUnlocked(missionCatalog, "m02-split-signal", save)).toBe(false);
    expect(isMissionUnlocked(missionCatalog, "m03-overdrive", save)).toBe(false);
  });

  it("unlocks the next mission after the previous mission is completed", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 2, elapsedMs: 140000, creditsEarned: 120 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m02-split-signal");
    expect(getMissionProgressState(missionCatalog, "m01-gridfall", save)).toBe("completed");
    expect(getMissionProgressState(missionCatalog, "m02-split-signal", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m03-overdrive", save)).toBe("locked");
  });

  it("unlocks mission 04 and mission 05 through sequential campaign clears", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });
    markMissionComplete(save, "m03-overdrive", { rating: 1, elapsedMs: 220000, creditsEarned: 220 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m04-crossfire");
    expect(getMissionProgressState(missionCatalog, "m03-overdrive", save)).toBe("completed");
    expect(getMissionProgressState(missionCatalog, "m04-crossfire", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m05-blackout-spire", save)).toBe("locked");

    markMissionComplete(save, "m04-crossfire", { rating: 2, elapsedMs: 210000, creditsEarned: 260 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m05-blackout-spire");
    expect(getMissionProgressState(missionCatalog, "m05-blackout-spire", save)).toBe("available");
  });

  it("unlocks missions 06 through 08 through sequential campaign clears", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });
    markMissionComplete(save, "m03-overdrive", { rating: 1, elapsedMs: 220000, creditsEarned: 220 });
    markMissionComplete(save, "m04-crossfire", { rating: 2, elapsedMs: 210000, creditsEarned: 260 });
    markMissionComplete(save, "m05-blackout-spire", { rating: 1, elapsedMs: 260000, creditsEarned: 320 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m06-storm-ring");
    expect(getMissionProgressState(missionCatalog, "m06-storm-ring", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m07-twin-reactors", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m08-dominion-crown", save)).toBe("locked");

    markMissionComplete(save, "m06-storm-ring", { rating: 2, elapsedMs: 260000, creditsEarned: 380 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m07-twin-reactors");
    expect(getMissionProgressState(missionCatalog, "m07-twin-reactors", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m08-dominion-crown", save)).toBe("locked");

    markMissionComplete(save, "m07-twin-reactors", { rating: 1, elapsedMs: 300000, creditsEarned: 440 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m08-dominion-crown");
    expect(getMissionProgressState(missionCatalog, "m08-dominion-crown", save)).toBe("available");
  });

  it("unlocks missions 09 through 12 through sequential campaign clears", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });
    markMissionComplete(save, "m03-overdrive", { rating: 1, elapsedMs: 220000, creditsEarned: 220 });
    markMissionComplete(save, "m04-crossfire", { rating: 2, elapsedMs: 210000, creditsEarned: 260 });
    markMissionComplete(save, "m05-blackout-spire", { rating: 1, elapsedMs: 260000, creditsEarned: 320 });
    markMissionComplete(save, "m06-storm-ring", { rating: 2, elapsedMs: 260000, creditsEarned: 380 });
    markMissionComplete(save, "m07-twin-reactors", { rating: 1, elapsedMs: 300000, creditsEarned: 440 });
    markMissionComplete(save, "m08-dominion-crown", { rating: 1, elapsedMs: 340000, creditsEarned: 520 });

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m09-void-bridge");
    expect(getMissionProgressState(missionCatalog, "m09-void-bridge", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m10-orbital-lock", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m11-signal-cascade", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m12-bytewerk-siege", save)).toBe("locked");

    markMissionComplete(save, "m09-void-bridge", { rating: 2, elapsedMs: 340000, creditsEarned: 600 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m10-orbital-lock");
    expect(getMissionProgressState(missionCatalog, "m10-orbital-lock", save)).toBe("available");

    markMissionComplete(save, "m10-orbital-lock", { rating: 1, elapsedMs: 380000, creditsEarned: 680 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m11-signal-cascade");
    expect(getMissionProgressState(missionCatalog, "m11-signal-cascade", save)).toBe("available");

    markMissionComplete(save, "m11-signal-cascade", { rating: 1, elapsedMs: 420000, creditsEarned: 760 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m12-bytewerk-siege");
    expect(getMissionProgressState(missionCatalog, "m12-bytewerk-siege", save)).toBe("available");
  });

  it("unlocks missions 13 through 15 through sequential campaign clears", () => {
    const save = completeThrough(12);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m13-quantum-split");
    expect(getMissionProgressState(missionCatalog, "m13-quantum-split", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m14-reactor-maze", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m15-neon-throne", save)).toBe("locked");

    markMissionComplete(save, "m13-quantum-split", { rating: 2, elapsedMs: 470000, creditsEarned: 960 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m14-reactor-maze");
    expect(getMissionProgressState(missionCatalog, "m14-reactor-maze", save)).toBe("available");

    markMissionComplete(save, "m14-reactor-maze", { rating: 1, elapsedMs: 520000, creditsEarned: 1080 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m15-neon-throne");
    expect(getMissionProgressState(missionCatalog, "m15-neon-throne", save)).toBe("available");
  });

  it("unlocks missions 16 through 18 through sequential campaign clears", () => {
    const save = completeThrough(15);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m16-citadel-arc");
    expect(getMissionProgressState(missionCatalog, "m16-citadel-arc", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m17-obsidian-relay", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m18-dominion-nexus", save)).toBe("locked");

    markMissionComplete(save, "m16-citadel-arc", { rating: 2, elapsedMs: 560000, creditsEarned: 1380 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m17-obsidian-relay");
    expect(getMissionProgressState(missionCatalog, "m17-obsidian-relay", save)).toBe("available");

    markMissionComplete(save, "m17-obsidian-relay", { rating: 1, elapsedMs: 610000, creditsEarned: 1540 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m18-dominion-nexus");
    expect(getMissionProgressState(missionCatalog, "m18-dominion-nexus", save)).toBe("available");
  });

  it("unlocks missions 19 through 21 through sequential campaign clears", () => {
    const save = completeThrough(18);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m19-helix-foundry");
    expect(getMissionProgressState(missionCatalog, "m19-helix-foundry", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m20-eclipse-array", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m21-omega-dominion", save)).toBe("locked");

    markMissionComplete(save, "m19-helix-foundry", { rating: 2, elapsedMs: 660000, creditsEarned: 1920 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m20-eclipse-array");
    expect(getMissionProgressState(missionCatalog, "m20-eclipse-array", save)).toBe("available");

    markMissionComplete(save, "m20-eclipse-array", { rating: 1, elapsedMs: 710000, creditsEarned: 2140 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m21-omega-dominion");
    expect(getMissionProgressState(missionCatalog, "m21-omega-dominion", save)).toBe("available");
  });

  it("unlocks missions 22 through 24 through sequential campaign clears", () => {
    const save = completeThrough(21);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m22-singularity-breach");
    expect(getMissionProgressState(missionCatalog, "m22-singularity-breach", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m23-aurora-crucible", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m24-bytewerk-ascendant", save)).toBe("locked");

    markMissionComplete(save, "m22-singularity-breach", { rating: 2, elapsedMs: 780000, creditsEarned: 2640 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m23-aurora-crucible");
    expect(getMissionProgressState(missionCatalog, "m23-aurora-crucible", save)).toBe("available");

    markMissionComplete(save, "m23-aurora-crucible", { rating: 1, elapsedMs: 830000, creditsEarned: 2920 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m24-bytewerk-ascendant");
    expect(getMissionProgressState(missionCatalog, "m24-bytewerk-ascendant", save)).toBe("available");
  });

  it("unlocks missions 25 through 27 through sequential campaign clears", () => {
    const save = completeThrough(24);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m25-vortex-obelisk");
    expect(getMissionProgressState(missionCatalog, "m25-vortex-obelisk", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m26-radiant-lockdown", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m27-dominion-apex", save)).toBe("locked");

    markMissionComplete(save, "m25-vortex-obelisk", { rating: 2, elapsedMs: 900000, creditsEarned: 3540 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m26-radiant-lockdown");
    expect(getMissionProgressState(missionCatalog, "m26-radiant-lockdown", save)).toBe("available");

    markMissionComplete(save, "m26-radiant-lockdown", { rating: 1, elapsedMs: 960000, creditsEarned: 3880 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m27-dominion-apex");
    expect(getMissionProgressState(missionCatalog, "m27-dominion-apex", save)).toBe("available");
  });

  it("unlocks missions 28 through 30 through sequential campaign clears", () => {
    const save = completeThrough(27);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m28-zenith-fracture");
    expect(getMissionProgressState(missionCatalog, "m28-zenith-fracture", save)).toBe("available");
    expect(getMissionProgressState(missionCatalog, "m29-neon-singularity", save)).toBe("locked");
    expect(getMissionProgressState(missionCatalog, "m30-bytewerk-dominion", save)).toBe("locked");

    markMissionComplete(save, "m28-zenith-fracture", { rating: 2, elapsedMs: 1020000, creditsEarned: 4620 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m29-neon-singularity");
    expect(getMissionProgressState(missionCatalog, "m29-neon-singularity", save)).toBe("available");

    markMissionComplete(save, "m29-neon-singularity", { rating: 1, elapsedMs: 1080000, creditsEarned: 5020 });
    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m30-bytewerk-dominion");
    expect(getMissionProgressState(missionCatalog, "m30-bytewerk-dominion", save)).toBe("available");
  });

  it("keeps the final campaign mission playable when the current slice is complete", () => {
    const save = completeThrough(missionCatalog.length);

    expect(getFirstIncompleteMission(missionCatalog, save).id).toBe("m30-bytewerk-dominion");
    expect(getMissionProgressState(missionCatalog, "m30-bytewerk-dominion", save)).toBe("completed");
  });
});
