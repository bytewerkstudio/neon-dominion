import { describe, expect, it } from "vitest";
import { getAvailableCredits, getEarnedCredits, getSpentCredits, purchaseUpgrade, upgradeCatalog } from "../../src/game/progression/upgrades";
import { createDefaultSave, markMissionComplete } from "../../src/game/save/saveGame";
import { missionCatalog } from "../../src/game/content/missions";

describe("upgrade progression", () => {
  it("tracks earned credits from completed mission rewards", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });

    expect(getEarnedCredits(save)).toBe(280);
    expect(getAvailableCredits(save)).toBe(280);
  });

  it("spends credits when buying an upgrade and prevents duplicate purchases", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });

    expect(purchaseUpgrade(save, "capacitor-boost")).toEqual({ ok: true });
    expect(save.unlockedUpgrades).toContain("capacitor-boost");
    expect(getAvailableCredits(save)).toBe(100);
    expect(purchaseUpgrade(save, "capacitor-boost")).toEqual({ ok: false, reason: "already-owned" });
  });

  it("supports multiple paid upgrade branches from campaign credits", () => {
    const save = createDefaultSave();

    markMissionComplete(save, "m01-gridfall", { rating: 3, elapsedMs: 90000, creditsEarned: 120 });
    markMissionComplete(save, "m02-split-signal", { rating: 2, elapsedMs: 150000, creditsEarned: 160 });
    markMissionComplete(save, "m03-overdrive", { rating: 2, elapsedMs: 180000, creditsEarned: 220 });

    expect(purchaseUpgrade(save, "capacitor-boost")).toEqual({ ok: true });
    expect(purchaseUpgrade(save, "reactor-core")).toEqual({ ok: true });
    expect(getAvailableCredits(save)).toBe(80);
    expect(purchaseUpgrade(save, "flux-conduits")).toEqual({ ok: false, reason: "insufficient-credits" });
  });

  it("supports late-campaign upgrade branches from deeper campaign rewards", () => {
    const save = createDefaultSave();

    for (const mission of missionCatalog.slice(0, 9)) {
      markMissionComplete(save, mission.id, {
        rating: 2,
        elapsedMs: 180000 + mission.difficulty * 1000,
        creditsEarned: mission.reward.credits
      });
    }

    expect(purchaseUpgrade(save, "capacitor-boost")).toEqual({ ok: true });
    expect(purchaseUpgrade(save, "reactor-core")).toEqual({ ok: true });
    expect(purchaseUpgrade(save, "flux-conduits")).toEqual({ ok: true });
    expect(purchaseUpgrade(save, "overdrive-matrix")).toEqual({ ok: true });
    expect(purchaseUpgrade(save, "capture-splice")).toEqual({ ok: true });
    expect(save.unlockedUpgrades).toEqual([
      "overdrive",
      "capacitor-boost",
      "reactor-core",
      "flux-conduits",
      "overdrive-matrix",
      "capture-splice"
    ]);
    expect(getSpentCredits(save)).toBe(2480);
    expect(getAvailableCredits(save)).toBe(540);
  });

  it("blocks upgrades when the save has not earned enough credits", () => {
    const save = createDefaultSave();

    expect(purchaseUpgrade(save, "capacitor-boost")).toEqual({ ok: false, reason: "insufficient-credits" });
    expect(save.unlockedUpgrades).not.toContain("capacitor-boost");
  });

  it("keeps catalog entries localized and priced for the upgrade lab", () => {
    expect(upgradeCatalog.find((upgrade) => upgrade.id === "capacitor-boost")).toMatchObject({
      cost: 180,
      titleKey: "upgrade.capacitorBoost.title",
      descriptionKey: "upgrade.capacitorBoost.description"
    });
    expect(upgradeCatalog.find((upgrade) => upgrade.id === "reactor-core")).toMatchObject({
      cost: 240,
      titleKey: "upgrade.reactorCore.title",
      descriptionKey: "upgrade.reactorCore.description"
    });
    expect(upgradeCatalog.find((upgrade) => upgrade.id === "flux-conduits")).toMatchObject({
      cost: 320,
      titleKey: "upgrade.fluxConduits.title",
      descriptionKey: "upgrade.fluxConduits.description"
    });
    expect(upgradeCatalog.find((upgrade) => upgrade.id === "overdrive-matrix")).toMatchObject({
      cost: 760,
      titleKey: "upgrade.overdriveMatrix.title",
      descriptionKey: "upgrade.overdriveMatrix.description"
    });
    expect(upgradeCatalog.find((upgrade) => upgrade.id === "capture-splice")).toMatchObject({
      cost: 980,
      titleKey: "upgrade.captureSplice.title",
      descriptionKey: "upgrade.captureSplice.description"
    });
  });
});
