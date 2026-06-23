export type LanguageCode = "de" | "en";

export type TowerOwner = "player" | "enemy" | "neutral";

export type TowerKind = "core" | "relay" | "forge" | "shield";

export interface MissionTower {
  id: string;
  kind: TowerKind;
  owner: TowerOwner;
  x: number;
  y: number;
  energy: number;
  capacity: number;
  generation: number;
}

export interface MissionLink {
  from: string;
  to: string;
}

export interface MissionReward {
  credits: number;
}

export interface MissionObjective {
  type: "captureAllHostile";
}

export interface MissionAiProfile {
  aggression: number;
  intervalMs: number;
  packetRatio: number;
}

export interface MissionDefinition {
  id: string;
  titleKey: string;
  briefingKey: string;
  difficulty: number;
  reward: MissionReward;
  objective: MissionObjective;
  aiProfile: MissionAiProfile;
  towers: MissionTower[];
  links: MissionLink[];
}
