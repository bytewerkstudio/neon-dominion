import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { releaseInfo } from "../../src/game/content/releaseInfo";

describe("release info", () => {
  it("publishes the requested 1.01.1 marketing version while keeping npm semver valid", () => {
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
      version: string;
      build: {
        win: { artifactName: string };
        nsis: { artifactName: string };
      };
    };

    expect(releaseInfo.marketingVersion).toBe("1.01.1");
    expect(packageJson.version).toBe("1.1.1");
    expect(packageJson.build.win.artifactName).toBe("NeonDominion-1.01.1-${arch}.${ext}");
    expect(packageJson.build.nsis.artifactName).toBe("NeonDominionSetup-1.01.1.exe");
  });
});
