import { createDefaultSave, deserializeSave, serializeSave, type SaveGame } from "./saveGame";

const storageKey = "neon-dominion-save-v1";

export function loadLocalSave(): SaveGame {
  if (!globalThis.localStorage) {
    return createDefaultSave();
  }
  return deserializeSave(globalThis.localStorage.getItem(storageKey));
}

export function persistLocalSave(save: SaveGame): void {
  if (!globalThis.localStorage) {
    return;
  }
  globalThis.localStorage.setItem(storageKey, serializeSave(save));
}

export function cloneSave(save: SaveGame): SaveGame {
  return deserializeSave(serializeSave(save));
}
