import { describe, expect, it } from "vitest";
import { classifyFiles, maxTier, tierAtLeast } from "../../../scripts/governance-manifest.mjs";

describe("minimum review tiers", () => {
  const tiers = ["T0", "T1", "T2", "T3", "T4"];

  it("implements the complete governance tier order through the public classifier", () => {
    for (const [i, a] of tiers.entries()) {
      for (const [j, b] of tiers.entries()) {
        const pathTriggers = [a, b].map((minTier, index) => ({
          id: String(index), paths: ["docs/example.md"], minTier,
        }));
        expect(classifyFiles(["docs/example.md"], { pathTriggers }).suggestedTier)
          .toBe(tiers[Math.max(i, j)]);
        expect(tierAtLeast(a, b)).toBe(i >= j);
      }
    }
  });

  it("preserves ordering of unrecognized inputs for existing manifest readers", () => {
    expect(maxTier("unknown", "T0")).toBe("T0");
    expect(tierAtLeast("T0", "unknown")).toBe(true);
    expect(maxTier("unknown", "other")).toBe("unknown");
  });
});
