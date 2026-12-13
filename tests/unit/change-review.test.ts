import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  changes,
  readings,
  reviewExample,
  reviewPaths,
} from "../../lib/qa/change-review";
import {
  classifyFiles,
  loadManifest,
} from "../../scripts/governance-manifest.mjs";

describe("QA change worksheet", () => {
  it("routes individual service files even with no manifest trigger and preserves the combined tier", () => {
    const manifest = loadManifest();
    for (const path of [...changes.leave.paths, ...changes.pay.paths]) {
      expect(reviewPaths([path]).checks).toHaveLength(1);
      expect(existsSync(path)).toBe(true);
    }
    const review = reviewPaths(changes.combined.paths);
    expect(review.checks.map((c) => c.owner)).toEqual([
      "QA",
      "Payroll reviewer",
      "Calculation maintainer",
    ]);
    expect(classifyFiles(review.paths, manifest).suggestedTier).toBe("T3");
    expect(classifyFiles(["README.md"], manifest).suggestedTier).toBe("T0");
    for (const check of reviewPaths([...changes.leave.paths, ...review.paths])
      .checks) {
      for (const test of check.command
        .split(" ")
        .filter((path) => path.startsWith("tests/"))) {
        expect(existsSync(test)).toBe(true);
      }
    }
  });

  it("flags unrelated files without dropping the matched ones or counting them twice", () => {
    const paths = [
      "README.md",
      ...changes.leave.paths,
      ...changes.leave.paths,
      "lib/pto/effective-statement.ts",
    ];
    const review = reviewPaths(paths);
    expect(review.unmapped).toEqual(["README.md"]);
    expect(review.checks).toHaveLength(2);
    expect(review.checks[0].paths).toHaveLength(2);
    expect(reviewPaths(paths.reverse())).toEqual(review);
    expect(reviewPaths([]).checks).toEqual([]);
  });

  it("separates observations from the scope of a change", () => {
    const results = {
      early: "wrong-hours",
      corrected: "match",
      hidden: "wrong-day",
      twin: "trace-required",
      unsupported: "wrong-hours",
      absent: "match",
    };
    for (const change of Object.keys(changes) as (keyof typeof changes)[]) {
      for (const reading of Object.keys(
        readings,
      ) as (keyof typeof readings)[]) {
        const example = reviewExample(change, reading);
        expect(example.finding.result).toBe(results[reading]);
        expect(example.plan.checks).toHaveLength(changes[change].paths.length);
        expect(example.plan.unmapped).toEqual([]);
      }
    }
    expect(
      reviewExample("leave", "absent").finding.observed.balanceHours,
    ).toBeNull();
    expect(reviewExample("pay", "twin").finding.possibleTimes).toHaveLength(2);
  });
});
