import { describe, expect, it } from "vitest";
import { checkPtoRead } from "@/lib/qa/pto-release-check";
import { noon, replayPto, samples } from "../../demo/app/pto-replay";

const before = new Date(noon.getTime() - 1);
describe("PTO read replay", () => {
  it("catches a wrong day even when an hours-only check passes", () => {
    const check = replayPto(samples.date.rows, before, "A");
    expect(check.observed.balanceHours).toBe(check.expected.balanceHours);
    expect(check.observed.balanceAsOfDate).toBe("2026-12-10");
    expect(check.expected.balanceAsOfDate).toBe("2026-12-09");
    expect(check.result).toBe("wrong-day");
    expect(replayPto(samples.date.rows, noon, "A").result).toBe("match");
    expect(replayPto([...samples.date.rows].reverse(), before, "A")).toEqual(
      check,
    );
  });

  it("cannot identify which timestamp the service selected from these fields", () => {
    const check = replayPto(samples.twin.rows, before, "A");
    expect(check).toEqual(replayPto(samples.twin.rows, before, "B"));
    expect(check.result).toBe("trace-required");
    expect(check.possibleTimes).toEqual([
      "2026-12-10T12:00:00.000Z",
      "2026-12-10T09:00:00.000Z",
    ]);
    expect(replayPto(samples.twin.rows, noon, "B").result).toBe(
      "trace-required",
    );
  });

  it("distinguishes no statement, a fabricated zero and a dated zero", () => {
    const { rows } = samples.zero;
    expect(replayPto(rows, before, "B").observed).toEqual({
      balanceHours: null,
      balanceAsOfDate: null,
    });
    expect(replayPto(rows, before, "C").result).toBe("wrong-hours");
    expect(replayPto(rows, noon, "C").observed).toEqual({
      balanceHours: 0,
      balanceAsOfDate: "2026-12-10",
    });
    expect(replayPto(rows, noon, "C").result).toBe("match");
  });

  it("rejects malformed synthetic histories", () => {
    const row = { hours: 5, asOfDate: noon };
    const read = { balanceHours: null, balanceAsOfDate: null };
    expect(() => checkPtoRead([row, row], noon, read)).toThrow();
    expect(() => checkPtoRead([row], new Date(NaN), read)).toThrow();
    expect(() => checkPtoRead([{ ...row, hours: NaN }], noon, read)).toThrow();
  });
});
