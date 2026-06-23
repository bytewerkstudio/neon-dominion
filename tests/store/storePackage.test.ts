import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { releaseInfo } from "../../src/game/content/releaseInfo";

interface StorePackage {
  title: string;
  studio: string;
  version: string;
  price: {
    amount: number;
    currency: string;
  };
  platform: string[];
  releaseModel: string[];
  installer: string;
  portableExecutable: string;
  descriptions: {
    de: {
      short: string;
      long: string;
    };
    en: {
      short: string;
      long: string;
    };
  };
  screenshots: Array<{
    label: string;
    path: string;
    purpose: string;
  }>;
  systemRequirements: {
    minimum: {
      os: string;
      cpu: string;
      memory: string;
      gpu: string;
      storage: string;
    };
  };
}

const storePackagePath = "docs/store/bytewerk-store-package.json";

function readStorePackage(): StorePackage {
  return JSON.parse(readFileSync(storePackagePath, "utf8")) as StorePackage;
}

describe("Bytewerk Studio store package", () => {
  it("publishes Neon Dominion as a 20 EUR v1.01.1 Windows product", () => {
    const storePackage = readStorePackage();

    expect(storePackage.title).toBe("Neon Dominion");
    expect(storePackage.studio).toBe("Bytewerk Studio");
    expect(storePackage.version).toBe(releaseInfo.marketingVersion);
    expect(storePackage.price).toEqual({ amount: 20, currency: "EUR" });
    expect(storePackage.platform).toContain("Windows 10 x64");
    expect(storePackage.platform).toContain("Windows 11 x64");
    expect(storePackage.releaseModel).toEqual(expect.arrayContaining(["offline", "no DRM", "no account", "no in-app purchases"]));
  });

  it("points at the rebuilt installer and portable executable", () => {
    const storePackage = readStorePackage();

    expect(storePackage.installer).toBe("release/NeonDominionSetup-1.01.1.exe");
    expect(storePackage.portableExecutable).toBe("release/NeonDominion-1.01.1-x64.exe");
    expect(existsSync(storePackage.installer)).toBe(true);
    expect(existsSync(storePackage.portableExecutable)).toBe(true);
    expect(statSync(storePackage.installer).size).toBeGreaterThan(100_000_000);
    expect(statSync(storePackage.portableExecutable).size).toBeGreaterThan(100_000_000);
  });

  it("contains German and English commercial descriptions", () => {
    const storePackage = readStorePackage();

    expect(storePackage.descriptions.de.short).toContain("Erobere");
    expect(storePackage.descriptions.de.long).toContain("dreissig handgebaute Missionen");
    expect(storePackage.descriptions.de.long).toContain("fuenf Gameplay-Upgrades");
    expect(storePackage.descriptions.de.long.length).toBeGreaterThan(300);
    expect(storePackage.descriptions.en.short).toContain("Capture");
    expect(storePackage.descriptions.en.long).toContain("thirty hand-built missions");
    expect(storePackage.descriptions.en.long).toContain("five gameplay upgrades");
    expect(storePackage.descriptions.en.long.length).toBeGreaterThan(300);
  });

  it("uses real store screenshot files with clear marketing purposes", () => {
    const storePackage = readStorePackage();

    expect(storePackage.screenshots).toHaveLength(6);
    for (const screenshot of storePackage.screenshots) {
      expect(screenshot.label.length).toBeGreaterThan(4);
      expect(screenshot.purpose.length).toBeGreaterThan(16);
      expect(existsSync(screenshot.path)).toBe(true);
      expect(statSync(screenshot.path).size).toBeGreaterThan(100_000);
    }
  });

  it("lists complete minimum system requirements", () => {
    const requirements = readStorePackage().systemRequirements.minimum;

    expect(requirements.os).toContain("Windows");
    expect(requirements.cpu).toContain("Dual-core");
    expect(requirements.memory).toContain("4 GB");
    expect(requirements.gpu).toContain("WebGL");
    expect(requirements.storage).toContain("500 MB");
  });
});
