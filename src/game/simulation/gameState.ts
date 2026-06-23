import type { LanguageCode, MissionDefinition, MissionLink, MissionTower, TowerOwner } from "../content/missionTypes";
import { applyTowerUpgradeBonuses, getCaptureEnergyFloor, getOverdriveEnergyBonus } from "../progression/upgrades";

export type MissionStatus = "playing" | "won" | "lost";

export interface TowerState extends MissionTower {
  pulse: number;
}

export interface EnergyPacket {
  id: string;
  from: string;
  to: string;
  owner: TowerOwner;
  amount: number;
  progress: number;
  travelMs: number;
}

export interface DispatchResult {
  ok: boolean;
  reason?: "not-playing" | "missing-tower" | "not-linked" | "not-owned" | "insufficient-energy";
}

export interface GameState {
  missionId: string;
  language: LanguageCode;
  towers: Record<string, TowerState>;
  links: MissionLink[];
  packets: EnergyPacket[];
  selectedTowerId: string | null;
  elapsedMs: number;
  aiTimerMs: number;
  status: MissionStatus;
  overdriveCharge: number;
  messageKey: string | null;
  aiProfile: MissionDefinition["aiProfile"];
  rewardCredits: number;
  unlockedUpgrades: string[];
}

let packetSequence = 0;

export function createGameState(mission: MissionDefinition, language: LanguageCode, unlockedUpgrades: string[] = []): GameState {
  const towers: Record<string, TowerState> = {};

  for (const tower of mission.towers) {
    const upgradedTower = applyTowerUpgradeBonuses(tower, unlockedUpgrades);
    towers[tower.id] = {
      ...upgradedTower,
      pulse: 0
    };
  }

  return {
    missionId: mission.id,
    language,
    towers,
    links: mission.links.map((link) => ({ ...link })),
    packets: [],
    selectedTowerId: null,
    elapsedMs: 0,
    aiTimerMs: 0,
    status: "playing",
    overdriveCharge: 0,
    messageKey: null,
    aiProfile: mission.aiProfile,
    rewardCredits: mission.reward.credits,
    unlockedUpgrades: [...unlockedUpgrades]
  };
}

export function dispatchEnergy(state: GameState, fromId: string, toId: string, amount: number): DispatchResult {
  if (state.status !== "playing") {
    return { ok: false, reason: "not-playing" };
  }

  return dispatchOwnedEnergy(state, fromId, toId, amount, "player");
}

export function activateOverdrive(state: GameState): boolean {
  if (state.status !== "playing" || state.overdriveCharge < 100) {
    return false;
  }

  const energyBonus = getOverdriveEnergyBonus(state.unlockedUpgrades);

  for (const tower of Object.values(state.towers)) {
    if (tower.owner === "player") {
      tower.energy = Math.min(tower.capacity, tower.energy + energyBonus);
      tower.pulse = 1;
    }
  }

  state.overdriveCharge = 0;
  return true;
}

export function stepSimulation(state: GameState, deltaMs: number): void {
  if (state.status !== "playing") {
    return;
  }

  const dtSeconds = deltaMs / 1000;
  state.elapsedMs += deltaMs;
  state.aiTimerMs += deltaMs;
  state.overdriveCharge = Math.min(100, state.overdriveCharge + dtSeconds * 4.5);

  for (const tower of Object.values(state.towers)) {
    if (tower.owner !== "neutral") {
      const ownerBoost = tower.owner === "player" ? 1 : state.aiProfile.aggression;
      tower.energy = Math.min(tower.capacity, tower.energy + tower.generation * ownerBoost * dtSeconds);
    }
    tower.pulse = Math.max(0, tower.pulse - dtSeconds * 2.8);
  }

  advancePackets(state, deltaMs);

  while (state.aiTimerMs >= state.aiProfile.intervalMs) {
    state.aiTimerMs -= state.aiProfile.intervalMs;
    runEnemyAi(state);
  }

  updateStatus(state);
}

export function getLinkedTowerIds(state: GameState, towerId: string): string[] {
  return state.links.flatMap((link) => {
    if (link.from === towerId) {
      return [link.to];
    }
    if (link.to === towerId) {
      return [link.from];
    }
    return [];
  });
}

export function areLinked(state: GameState, fromId: string, toId: string): boolean {
  return state.links.some((link) => (link.from === fromId && link.to === toId) || (link.from === toId && link.to === fromId));
}

function dispatchOwnedEnergy(
  state: GameState,
  fromId: string,
  toId: string,
  amount: number,
  owner: TowerOwner
): DispatchResult {
  const from = state.towers[fromId];
  const to = state.towers[toId];

  if (!from || !to) {
    return { ok: false, reason: "missing-tower" };
  }
  if (!areLinked(state, fromId, toId)) {
    return { ok: false, reason: "not-linked" };
  }
  if (from.owner !== owner) {
    return { ok: false, reason: "not-owned" };
  }

  const sendAmount = Math.floor(Math.min(amount, from.energy));
  if (sendAmount < 5) {
    return { ok: false, reason: "insufficient-energy" };
  }

  from.energy -= sendAmount;
  from.pulse = 1;
  state.packets.push({
    id: `packet-${++packetSequence}`,
    from: fromId,
    to: toId,
    owner,
    amount: sendAmount,
    progress: 0,
    travelMs: getTravelMs(from, to) * getPacketTravelMultiplier(state, owner)
  });

  return { ok: true };
}

function advancePackets(state: GameState, deltaMs: number): void {
  const remaining: EnergyPacket[] = [];

  for (const packet of state.packets) {
    packet.progress += deltaMs / packet.travelMs;

    if (packet.progress >= 1) {
      applyPacketToTower(state, packet);
    } else {
      remaining.push(packet);
    }
  }

  state.packets = remaining;
}

function applyPacketToTower(state: GameState, packet: EnergyPacket): void {
  const target = state.towers[packet.to];
  if (!target) {
    return;
  }

  target.pulse = 1;

  if (target.owner === packet.owner) {
    target.energy = Math.min(target.capacity, target.energy + packet.amount);
    return;
  }

  target.energy -= packet.amount;
  if (target.energy <= 0) {
    target.owner = packet.owner;
    const captureFloor = packet.owner === "player" ? getCaptureEnergyFloor(state.unlockedUpgrades) : 8;
    target.energy = Math.min(target.capacity, Math.max(captureFloor, Math.abs(target.energy)));
  }
}

function runEnemyAi(state: GameState): void {
  const enemyTowers = Object.values(state.towers)
    .filter((tower) => tower.owner === "enemy" && tower.energy >= tower.capacity * 0.35)
    .sort((a, b) => b.energy - a.energy);

  for (const enemyTower of enemyTowers) {
    const targetId = getLinkedTowerIds(state, enemyTower.id)
      .map((id) => state.towers[id])
      .filter((tower): tower is TowerState => Boolean(tower) && tower.owner !== "enemy")
      .sort((a, b) => ownerPriority(a.owner) - ownerPriority(b.owner) || a.energy - b.energy)[0]?.id;

    if (!targetId) {
      continue;
    }

    const amount = Math.floor(enemyTower.energy * state.aiProfile.packetRatio);
    dispatchOwnedEnergy(state, enemyTower.id, targetId, amount, "enemy");
  }
}

function updateStatus(state: GameState): void {
  const towers = Object.values(state.towers);
  const playerCount = towers.filter((tower) => tower.owner === "player").length;
  const enemyCount = towers.filter((tower) => tower.owner === "enemy").length;

  if (playerCount === 0) {
    state.status = "lost";
    state.messageKey = "hud.defeat";
  } else if (enemyCount === 0) {
    state.status = "won";
    state.messageKey = "hud.victory";
  }
}

function getTravelMs(from: MissionTower, to: MissionTower): number {
  const distance = Math.hypot(from.x - to.x, from.y - to.y);
  return Math.max(650, Math.min(2400, distance * 3.2));
}

function getPacketTravelMultiplier(state: GameState, owner: TowerOwner): number {
  if (owner === "player" && state.unlockedUpgrades.includes("flux-conduits")) {
    return 0.82;
  }
  return 1;
}

function ownerPriority(owner: TowerOwner): number {
  if (owner === "player") {
    return 0;
  }
  if (owner === "neutral") {
    return 1;
  }
  return 2;
}
