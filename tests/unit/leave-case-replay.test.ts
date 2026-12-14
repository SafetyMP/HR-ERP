import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { reviewExample } from "../../lib/qa/change-review";
import { leavePlan } from "../../lib/qa/leave-plan";
import { tracePto, samples, noon } from "../../demo/app/pto-replay";

it("keeps CLI compatibility for older planner and review packets and rejects inconsistent edits", () => {
  const dir = mkdtempSync(join(tmpdir(), "synthetic-hr-"));
  const file = join(dir, "case.json");
  const replay = (data: unknown) => {
    writeFileSync(file, JSON.stringify(data));
    return JSON.parse(
      execFileSync(
        process.execPath,
        ["--import", "tsx", "scripts/review-change.ts", "--replay", file],
        { encoding: "utf8", stdio: "pipe" },
      ),
    );
  };
  try {
    const plan = leavePlan("combined", "early", 10);
    const twin = reviewExample("combined", "twin");
    for (const data of [plan, twin]) {
      const reply = replay(data);
      expect(reply).toMatchObject(data);
      expect(reply.governance.suggestedTier).toBe("T3");
    }
    expect(() => replay({ ...plan, days: 9 })).toThrow(/differs/);
    expect(() =>
      replay({ ...twin, finding: { ...twin.finding, result: "match" } }),
    ).toThrow(/differs/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("a matching projection stays ambiguous while simulated selections differ", () => {
  const before = new Date(noon.getTime() - 1);
  const { rows } = samples.twin;
  const a = tracePto(rows, before, "A");
  const b = tracePto(rows, before, "B");
  expect(a.finding).toEqual(b.finding);
  expect(a.finding.result).toBe("trace-required");
  expect(a.selected).toEqual(noon);
  expect(b.selected).toEqual(rows[0].asOfDate);
  expect(tracePto(rows, noon, "B").selected).toEqual(noon);
});
