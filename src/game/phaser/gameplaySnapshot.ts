import type { MissionStatus } from "../simulation/gameState";

export interface GameplaySnapshot {
  status: MissionStatus;
  elapsedMs: number;
  playerTowers: number;
  enemyTowers: number;
  neutralTowers: number;
  playerEnergy: number;
  selectedTowerId: string | null;
  overdriveCharge: number;
  packetsInFlight: number;
}

export interface GameplayController {
  pause: () => void;
  resume: () => void;
  restart: () => void;
  overdrive: () => void;
}

export const emptyGameplaySnapshot: GameplaySnapshot = {
  status: "playing",
  elapsedMs: 0,
  playerTowers: 0,
  enemyTowers: 0,
  neutralTowers: 0,
  playerEnergy: 0,
  selectedTowerId: null,
  overdriveCharge: 0,
  packetsInFlight: 0
};
