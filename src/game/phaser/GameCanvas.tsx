import { useEffect, useRef } from "react";
import Phaser from "phaser";
import type { MissionDefinition, LanguageCode } from "../content/missionTypes";
import { GameplayScene } from "./GameplayScene";
import type { GameplayController, GameplaySnapshot } from "./gameplaySnapshot";

interface GameCanvasProps {
  mission: MissionDefinition;
  language: LanguageCode;
  reducedMotion: boolean;
  unlockedUpgrades: string[];
  onSnapshot: (snapshot: GameplaySnapshot) => void;
  onControllerReady: (controller: GameplayController | null) => void;
  onMissionEnd: (status: "won" | "lost", elapsedMs: number) => void;
  onDispatch: () => void;
  onCapture: () => void;
}

export function GameCanvas({
  mission,
  language,
  reducedMotion,
  unlockedUpgrades,
  onSnapshot,
  onControllerReady,
  onMissionEnd,
  onDispatch,
  onCapture
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const unlockedUpgradeKey = unlockedUpgrades.join("|");

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const scene = new GameplayScene({
      mission,
      language,
      reducedMotion,
      unlockedUpgrades,
      onSnapshot,
      onMissionEnd,
      onDispatch,
      onCapture
    });

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 1280,
      height: 720,
      backgroundColor: "#070a12",
      scene,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      render: {
        antialias: true,
        pixelArt: false
      }
    });

    onControllerReady({
      pause: () => scene.pauseGame(),
      resume: () => scene.resumeGame(),
      restart: () => scene.restartGame(),
      overdrive: () => scene.activateOverdrive()
    });

    return () => {
      onControllerReady(null);
      game.destroy(true);
    };
  }, [language, mission, onCapture, onControllerReady, onDispatch, onMissionEnd, onSnapshot, reducedMotion, unlockedUpgradeKey]);

  return <div className="game-canvas" ref={containerRef} />;
}
