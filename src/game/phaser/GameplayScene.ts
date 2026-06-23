import Phaser from "phaser";
import { assetManifest } from "../assets/assetManifest";
import type { LanguageCode, MissionDefinition, TowerKind, TowerOwner } from "../content/missionTypes";
import {
  activateOverdrive,
  createGameState,
  dispatchEnergy,
  getLinkedTowerIds,
  stepSimulation,
  type GameState,
  type TowerState
} from "../simulation/gameState";
import type { GameplaySnapshot } from "./gameplaySnapshot";

interface GameplaySceneOptions {
  mission: MissionDefinition;
  language: LanguageCode;
  reducedMotion: boolean;
  unlockedUpgrades: string[];
  onSnapshot: (snapshot: GameplaySnapshot) => void;
  onMissionEnd: (status: "won" | "lost", elapsedMs: number) => void;
  onDispatch: () => void;
  onCapture: () => void;
}

const ownerColor: Record<TowerOwner, number> = {
  player: 0x1de7ff,
  enemy: 0xff2f7d,
  neutral: 0xe9f7ff
};

const ownerFill: Record<TowerOwner, number> = {
  player: 0x0f6179,
  enemy: 0x791338,
  neutral: 0x4f5b68
};

export class GameplayScene extends Phaser.Scene {
  private state!: GameState;
  private linkGraphics!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private packetGraphics!: Phaser.GameObjects.Graphics;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private ended = false;
  private isPaused = false;

  constructor(private readonly options: GameplaySceneOptions) {
    super("GameplayScene");
  }

  preload(): void {
    this.load.image("neon-grid", assetManifest.backgrounds.neonGrid);
  }

  create(): void {
    this.state = createGameState(this.options.mission, this.options.language, this.options.unlockedUpgrades);

    const background = this.add.image(640, 360, "neon-grid");
    background.setDisplaySize(1280, 720);
    background.setAlpha(0.46);

    this.linkGraphics = this.add.graphics();
    this.towerGraphics = this.add.graphics();
    this.packetGraphics = this.add.graphics();

    for (const tower of Object.values(this.state.towers)) {
      const label = this.add
        .text(tower.x, tower.y + 44, "", {
          fontFamily: "Inter, Arial, sans-serif",
          fontSize: "13px",
          color: "#e9f7ff",
          align: "center"
        })
        .setOrigin(0.5, 0);
      this.labels.set(tower.id, label);
    }

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.handlePointer(pointer.worldX, pointer.worldY);
    });

    this.input.keyboard?.on("keydown-SPACE", () => {
      this.activateOverdrive();
    });

    this.renderState();
    this.emitSnapshot();
  }

  update(_: number, deltaMs: number): void {
    if (!this.state || this.isPaused) {
      return;
    }

    stepSimulation(this.state, deltaMs);
    this.renderState();
    this.emitSnapshot();

    if (!this.ended && this.state.status !== "playing") {
      this.ended = true;
      if (this.state.status === "won") {
        this.options.onCapture();
      }
      this.options.onMissionEnd(this.state.status, this.state.elapsedMs);
    }
  }

  pauseGame(): void {
    this.isPaused = true;
  }

  resumeGame(): void {
    this.isPaused = false;
  }

  restartGame(): void {
    this.ended = false;
    this.isPaused = false;
    this.state = createGameState(this.options.mission, this.options.language, this.options.unlockedUpgrades);
    this.renderState();
    this.emitSnapshot();
  }

  activateOverdrive(): void {
    if (activateOverdrive(this.state)) {
      this.cameras.main.flash(this.options.reducedMotion ? 80 : 180, 29, 231, 255, false);
      this.renderState();
      this.emitSnapshot();
    }
  }

  private handlePointer(x: number, y: number): void {
    if (this.state.status !== "playing" || this.isPaused) {
      return;
    }

    const tower = this.findTowerAt(x, y);
    if (!tower) {
      this.state.selectedTowerId = null;
      this.renderState();
      this.emitSnapshot();
      return;
    }

    const selectedTower = this.state.selectedTowerId ? this.state.towers[this.state.selectedTowerId] : null;

    if (selectedTower?.owner === "player" && selectedTower.id !== tower.id) {
      const amount = Math.max(8, Math.floor(selectedTower.energy * 0.48));
      const result = dispatchEnergy(this.state, selectedTower.id, tower.id, amount);
      if (result.ok) {
        this.options.onDispatch();
        if (!this.options.reducedMotion) {
          this.cameras.main.shake(70, 0.0015);
        }
      }
    }

    this.state.selectedTowerId = tower.owner === "player" ? tower.id : null;
    this.renderState();
    this.emitSnapshot();
  }

  private findTowerAt(x: number, y: number): TowerState | null {
    let nearest: TowerState | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const tower of Object.values(this.state.towers)) {
      const distance = Phaser.Math.Distance.Between(x, y, tower.x, tower.y);
      if (distance < nearestDistance && distance <= this.getTowerRadius(tower.kind) + 10) {
        nearest = tower;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  private renderState(): void {
    this.linkGraphics.clear();
    this.towerGraphics.clear();
    this.packetGraphics.clear();

    this.drawLinks();
    this.drawPackets();
    this.drawTowers();
  }

  private drawLinks(): void {
    for (const link of this.state.links) {
      const from = this.state.towers[link.from];
      const to = this.state.towers[link.to];
      const selected = this.state.selectedTowerId;
      const isLinkedToSelection = Boolean(selected && (link.from === selected || link.to === selected));
      const linkColor = from.owner === to.owner && from.owner !== "neutral" ? ownerColor[from.owner] : 0x456779;

      this.linkGraphics.lineStyle(isLinkedToSelection ? 5 : 3, linkColor, isLinkedToSelection ? 0.72 : 0.32);
      this.linkGraphics.beginPath();
      this.linkGraphics.moveTo(from.x, from.y);
      this.linkGraphics.lineTo(to.x, to.y);
      this.linkGraphics.strokePath();
    }
  }

  private drawPackets(): void {
    for (const packet of this.state.packets) {
      const from = this.state.towers[packet.from];
      const to = this.state.towers[packet.to];
      if (!from || !to) {
        continue;
      }

      const x = Phaser.Math.Linear(from.x, to.x, packet.progress);
      const y = Phaser.Math.Linear(from.y, to.y, packet.progress);
      this.packetGraphics.fillStyle(ownerColor[packet.owner], 0.95);
      this.packetGraphics.fillCircle(x, y, 5 + Math.min(7, packet.amount / 14));
      this.packetGraphics.lineStyle(2, ownerColor[packet.owner], 0.35);
      this.packetGraphics.strokeCircle(x, y, 12);
    }
  }

  private drawTowers(): void {
    const selected = this.state.selectedTowerId;
    const linkedToSelected = selected ? new Set(getLinkedTowerIds(this.state, selected)) : new Set<string>();

    for (const tower of Object.values(this.state.towers)) {
      const radius = this.getTowerRadius(tower.kind);
      const color = ownerColor[tower.owner];
      const fill = ownerFill[tower.owner];
      const isSelected = tower.id === selected;
      const isLinked = linkedToSelected.has(tower.id);
      const energyRatio = tower.energy / tower.capacity;

      this.towerGraphics.lineStyle(isSelected ? 5 : 3, color, isSelected || isLinked ? 0.95 : 0.56);
      this.towerGraphics.fillStyle(fill, 0.88);
      this.towerGraphics.fillCircle(tower.x, tower.y, radius);
      this.towerGraphics.strokeCircle(tower.x, tower.y, radius);

      this.towerGraphics.lineStyle(5, color, 0.9);
      this.towerGraphics.beginPath();
      this.towerGraphics.arc(tower.x, tower.y, radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * energyRatio);
      this.towerGraphics.strokePath();

      if (isSelected) {
        this.towerGraphics.lineStyle(2, 0xffc857, 0.95);
        this.towerGraphics.strokeCircle(tower.x, tower.y, radius + 20);
      }

      if (tower.pulse > 0) {
        this.towerGraphics.lineStyle(2, color, tower.pulse * 0.5);
        this.towerGraphics.strokeCircle(tower.x, tower.y, radius + 26 * tower.pulse);
      }

      const label = this.labels.get(tower.id);
      label?.setText(`${this.kindLabel(tower.kind)}\n${Math.floor(tower.energy)}/${tower.capacity}`);
      label?.setColor(tower.owner === "enemy" ? "#ffd6e5" : tower.owner === "player" ? "#d8fbff" : "#eef6ff");
    }
  }

  private emitSnapshot(): void {
    const towers = Object.values(this.state.towers);
    this.options.onSnapshot({
      status: this.state.status,
      elapsedMs: this.state.elapsedMs,
      playerTowers: towers.filter((tower) => tower.owner === "player").length,
      enemyTowers: towers.filter((tower) => tower.owner === "enemy").length,
      neutralTowers: towers.filter((tower) => tower.owner === "neutral").length,
      playerEnergy: Math.floor(towers.filter((tower) => tower.owner === "player").reduce((total, tower) => total + tower.energy, 0)),
      selectedTowerId: this.state.selectedTowerId,
      overdriveCharge: Math.floor(this.state.overdriveCharge),
      packetsInFlight: this.state.packets.length
    });
  }

  private getTowerRadius(kind: TowerKind): number {
    if (kind === "core") {
      return 34;
    }
    if (kind === "shield") {
      return 31;
    }
    if (kind === "forge") {
      return 30;
    }
    return 27;
  }

  private kindLabel(kind: TowerKind): string {
    if (kind === "core") {
      return "CORE";
    }
    if (kind === "forge") {
      return "FORGE";
    }
    if (kind === "shield") {
      return "SHIELD";
    }
    return "RELAY";
  }
}
