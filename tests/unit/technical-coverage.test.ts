import { readdirSync, statSync } from "node:fs";
import { expect, it } from "vitest";
import { features } from "../../src/lib/navigation/feature-map";
import { cosineSimilarity } from "../../lib/analytics/skills-match";
import { assertValidProposalTransition } from "../../lib/governance/hitl";

const paths = features.flatMap((f) => [
  ...f.code,
  ...f.verification,
  ...f.entries,
]);
it("exposes each Next page and API route once in the technical explorer", () => {
  const actual = readdirSync("src/app", { recursive: true, encoding: "utf8" })
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => /(^|\/)(page\.tsx|route\.ts)$/.test(path))
    .map((path) => "src/app/" + path);
  expect(features.flatMap((f) => f.entries).sort()).toEqual(actual.sort());
});
it("maps every server domain and top-level script, with implementation and verification paths on disk", () => {
  expect(new Set(features.map((f) => f.id)).size).toBe(features.length);
  for (const f of features) {
    expect(f.code.length).toBeGreaterThan(0);
    expect(f.verification.length).toBeGreaterThan(0);
  }
  for (const path of new Set(paths)) {
    expect(path).not.toMatch(/(^\/|\.\.\/|^https?:)/);
    expect(statSync(path).isFile(), path).toBe(true);
  }
  for (const dir of readdirSync("lib", { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  )) {
    expect(
      paths.some((p) => p.startsWith("lib/" + dir.name + "/")),
      dir.name,
    ).toBe(true);
  }
  for (const file of readdirSync("scripts").filter((s) =>
    /\.(ts|mjs|sh)$/.test(s),
  )) {
    expect(paths).toContain("scripts/" + file);
  }
});
it("exercises the explorer's skill-vector example and the zero-vector limit", () => {
  expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
  expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
  expect(cosineSimilarity([1, 0], [0, 0])).toBe(0);
});
it("requires a review before approval and keeps a rejection terminal", () => {
  expect(() => assertValidProposalTransition("PROPOSED", "APPROVED")).toThrow();
  expect(() =>
    assertValidProposalTransition("AWAITING_REVIEW", "APPROVED"),
  ).not.toThrow();
  expect(() => assertValidProposalTransition("REJECTED", "EXECUTED")).toThrow();
});
