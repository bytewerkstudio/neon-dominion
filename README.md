# Neon Dominion

Neon Dominion is a premium 2D tower-conquest strategy game prototype for Bytewerk Studio. Players capture hostile cores by routing energy between towers on a neon-tech tactical grid.

## Current Build

- Visible release version: `1.01.1`
- Package semver: `1.1.1`
- Phaser + TypeScript + Vite game runtime
- React DOM overlay for menus, HUD, settings, mission select, and pause/result screens
- Electron desktop wrapper for Windows
- Thirty hand-built campaign missions
- Local offline save data
- Local achievements and campaign stat tracking
- Upgrade Lab with credit spending and five gameplay-affecting upgrade branches
- Procedural ambient/SFX audio
- Generated Neon-Tech background and gameplay concept assets

## Commands

```powershell
npm.cmd run dev
npm.cmd run electron:dev
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run package:win
```

The Windows package command creates the distributable files in `release/`, including `NeonDominionSetup-1.01.1.exe` when the builder completes on Windows.

## Controls

- Click a blue tower to select it.
- Click a linked neutral or red tower to send energy.
- Press Space or use the HUD button when Overdrive reaches 100%.
- Capture every hostile core to win.
