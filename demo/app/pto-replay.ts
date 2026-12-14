import { latestEffectiveStatement } from "../../lib/pto/effective-statement";
import {
  balanceRead,
  checkPtoRead,
  type Statement,
} from "../../lib/qa/pto-release-check";

export const noon = new Date("2026-12-10T12:00:00.000Z");
const earlier = { asOfDate: new Date("2026-12-09T09:00:00Z"), hours: 72 };
const atNoon = { asOfDate: noon, hours: 72 };
export const samples = {
  date: { title: "Equal hours on different dates", rows: [earlier, atNoon] },
  twin: {
    title: "Two identical readings today",
    rows: [{ asOfDate: new Date("2026-12-10T09:00:00Z"), hours: 72 }, atNoon],
  },
  zero: {
    title: "First statement shows zero",
    rows: [{ asOfDate: noon, hours: 0 }],
  },
} satisfies Record<string, { title: string; rows: Statement[] }>;

export const builds = {
  A: "Latest on file",
  B: "Effective at read time",
  C: "Missing becomes zero",
};

export function tracePto(
  rows: readonly Statement[],
  cutoff: Date,
  build: keyof typeof builds,
) {
  const row =
    build === "A"
      ? ([...rows].sort(
          (a, b) => b.asOfDate.getTime() - a.asOfDate.getTime(),
        )[0] ?? null)
      : latestEffectiveStatement(rows, cutoff);
  const observed = balanceRead(row);
  if (build === "C" && row === null) observed.balanceHours = 0;
  return {
    selected: row?.asOfDate ?? null,
    finding: checkPtoRead(rows, cutoff, observed),
  };
}

export function replayPto(...args: Parameters<typeof tracePto>) {
  return tracePto(...args).finding;
}
