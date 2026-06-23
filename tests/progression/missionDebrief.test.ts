import { describe, expect, it } from "vitest";
import { missionCatalog } from "../../src/game/content/missions";
import { buildMissionDebrief, calculateMissionRating } from "../../src/game/progression/missionDebrief";

describe("mission debrief", () => {
  it("rates fast clears with three stars and slower clears with fewer stars", () => {
    expect(calculateMissionRating(130000, 1)).toBe(3);
    expect(calculateMissionRating(160000, 1)).toBe(2);
    expect(calculateMissionRating(220000, 1)).toBe(1);
  });

  it("summarizes a victory with reward credits and the next campaign mission", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[0], "won", 130000);

    expect(debrief).toMatchObject({
      status: "won",
      titleKey: "debrief.victory.title",
      rating: 3,
      creditsEarned: 120,
      nextMissionId: "m02-split-signal"
    });
  });

  it("summarizes a defeat without credits or a next mission", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[0], "lost", 130000);

    expect(debrief).toMatchObject({
      status: "lost",
      titleKey: "debrief.defeat.title",
      rating: 0,
      creditsEarned: 0,
      nextMissionId: null
    });
  });

  it("offers mission 04 after mission 03 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[2], "won", 180000);

    expect(debrief.nextMissionId).toBe("m04-crossfire");
  });

  it("offers mission 06 after mission 05 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[4], "won", 240000);

    expect(debrief.nextMissionId).toBe("m06-storm-ring");
  });

  it("offers mission 09 after mission 08 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[7], "won", 320000);

    expect(debrief.nextMissionId).toBe("m09-void-bridge");
  });

  it("offers mission 13 after mission 12 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[11], "won", 440000);

    expect(debrief.nextMissionId).toBe("m13-quantum-split");
  });

  it("offers mission 16 after mission 15 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[14], "won", 520000);

    expect(debrief.nextMissionId).toBe("m16-citadel-arc");
  });

  it("offers mission 19 after mission 18 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[17], "won", 640000);

    expect(debrief.nextMissionId).toBe("m19-helix-foundry");
  });

  it("offers mission 22 after mission 21 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[20], "won", 760000);

    expect(debrief.nextMissionId).toBe("m22-singularity-breach");
  });

  it("offers mission 25 after mission 24 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[23], "won", 900000);

    expect(debrief.nextMissionId).toBe("m25-vortex-obelisk");
  });

  it("offers mission 28 after mission 27 is won", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[26], "won", 1080000);

    expect(debrief.nextMissionId).toBe("m28-zenith-fracture");
  });

  it("does not offer a next mission after the final campaign mission", () => {
    const debrief = buildMissionDebrief(missionCatalog, missionCatalog[29], "won", 1200000);

    expect(debrief.nextMissionId).toBeNull();
  });
});
