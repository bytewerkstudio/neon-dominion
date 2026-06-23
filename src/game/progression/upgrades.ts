import type { MissionTower } from "../content/missionTypes";
import type { SaveGame } from "../save/saveGame";

export type UpgradePurchaseResult =
  | { ok: true }
  | { ok: false; reason: "already-owned" | "insufficient-credits" | "unknown-upgrade" };

export interface UpgradeDefinition {
  id: string;
  cost: number;
  titleKey: string;
  descriptionKey: string;
}

export const upgradeCatalog: UpgradeDefinition[] = [
  {
    id: "overdrive",
    cost: 0,
    titleKey: "upgrade.overdrive.title",
    descriptionKey: "upgrade.overdrive.description"
  },
  {
    id: "capacitor-boost",
    cost: 180,
    titleKey: "upgrade.capacitorBoost.title",
    descriptionKey: "upgrade.capacitorBoost.description"
  },
  {
    id: "reactor-core",
    cost: 240,
    titleKey: "upgrade.reactorCore.title",
    descriptionKey: "upgrade.reactorCore.description"
  },
  {
    id: "flux-conduits",
    cost: 320,
    titleKey: "upgrade.fluxConduits.title",
    descriptionKey: "upgrade.fluxConduits.description"
  },
  {
    id: "overdrive-matrix",
    cost: 760,
    titleKey: "upgrade.overdriveMatrix.title",
    descriptionKey: "upgrade.overdriveMatrix.description"
  },
  {
    id: "capture-splice",
    cost: 980,
    titleKey: "upgrade.captureSplice.title",
    descriptionKey: "upgrade.captureSplice.description"
  }
];

export function getEarnedCredits(save: SaveGame): number {
  return Object.values(save.completedMissions).reduce((total, mission) => total + mission.creditsEarned, 0);
}

export function getSpentCredits(save: SaveGame): number {
  return save.unlockedUpgrades.reduce((total, upgradeId) => total + getUpgradeCost(upgradeId), 0);
}

export function getAvailableCredits(save: SaveGame): number {
  return Math.max(0, getEarnedCredits(save) - getSpentCredits(save));
}

export function purchaseUpgrade(save: SaveGame, upgradeId: string): UpgradePurchaseResult {
  const upgrade = upgradeCatalog.find((candidate) => candidate.id === upgradeId);
  if (!upgrade) {
    return { ok: false, reason: "unknown-upgrade" };
  }
  if (save.unlockedUpgrades.includes(upgradeId)) {
    return { ok: false, reason: "already-owned" };
  }
  if (getAvailableCredits(save) < upgrade.cost) {
    return { ok: false, reason: "insufficient-credits" };
  }

  save.unlockedUpgrades.push(upgradeId);
  return { ok: true };
}

export function applyTowerUpgradeBonuses(tower: MissionTower, unlockedUpgrades: string[]): MissionTower {
  if (tower.owner !== "player") {
    return tower;
  }

  let upgradedTower = { ...tower };

  if (unlockedUpgrades.includes("capacitor-boost")) {
    const capacity = upgradedTower.capacity + 12;
    upgradedTower = {
      ...upgradedTower,
      capacity,
      energy: Math.min(capacity, upgradedTower.energy + 12)
    };
  }

  if (unlockedUpgrades.includes("reactor-core")) {
    upgradedTower = {
      ...upgradedTower,
      generation: upgradedTower.generation + 2
    };
  }

  return upgradedTower;
}

export function getOverdriveEnergyBonus(unlockedUpgrades: string[]): number {
  return unlockedUpgrades.includes("overdrive-matrix") ? 48 : 32;
}

export function getCaptureEnergyFloor(unlockedUpgrades: string[]): number {
  return unlockedUpgrades.includes("capture-splice") ? 22 : 8;
}

function getUpgradeCost(upgradeId: string): number {
  return upgradeCatalog.find((upgrade) => upgrade.id === upgradeId)?.cost ?? 0;
}
