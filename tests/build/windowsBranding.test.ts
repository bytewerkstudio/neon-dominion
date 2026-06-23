import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface PackageJson {
  build?: {
    icon?: string;
    win?: {
      icon?: string;
      legalTrademarks?: string;
    };
    nsis?: {
      installerIcon?: string;
      uninstallerIcon?: string;
      installerHeaderIcon?: string;
      shortcutName?: string;
    };
  };
}

const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as PackageJson;

describe("windows release branding", () => {
  it("uses a custom Neon Dominion icon for the app and NSIS installer", () => {
    expect(packageJson.build?.icon).toBe("build/icon.ico");
    expect(packageJson.build?.win?.icon).toBe("build/icon.ico");
    expect(packageJson.build?.nsis?.installerIcon).toBe("build/icon.ico");
    expect(packageJson.build?.nsis?.uninstallerIcon).toBe("build/icon.ico");
    expect(packageJson.build?.nsis?.installerHeaderIcon).toBe("build/icon.ico");
  });

  it("keeps generated branding source assets large enough for premium Windows packaging", () => {
    const iconPath = "build/icon.ico";
    const previewPath = "build/icon-preview.png";

    expect(existsSync(iconPath)).toBe(true);
    expect(existsSync(previewPath)).toBe(true);
    expect(statSync(iconPath).size).toBeGreaterThan(40_000);
    expect(statSync(previewPath).size).toBeGreaterThan(10_000);
  });

  it("keeps Bytewerk Studio release identity in Windows metadata", () => {
    expect(packageJson.build?.win?.legalTrademarks).toContain("Bytewerk Studio");
    expect(packageJson.build?.nsis?.shortcutName).toBe("Neon Dominion");
  });
});
