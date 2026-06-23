import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import viteConfig from "../../vite.config";
import { assetManifest } from "../../src/game/assets/assetManifest";

describe("electron asset paths", () => {
  it("builds with relative asset paths so file:// Electron loads the renderer bundle", () => {
    expect(viteConfig).toMatchObject({ base: "./" });
  });

  it("does not expose root-absolute public asset URLs to the renderer", () => {
    expect(assetManifest.backgrounds.neonGrid.startsWith("/")).toBe(false);
    expect(assetManifest.concepts.gameplay.startsWith("/")).toBe(false);
  });

  it("keeps stylesheet background assets relative for packaged builds", () => {
    const css = readFileSync("src/app/styles.css", "utf8");

    expect(css).not.toContain('url("/assets/');
  });
});
