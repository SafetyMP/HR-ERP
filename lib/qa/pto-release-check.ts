import type { PtoSummaryApiShape } from "../../src/lib/pto/pto-summary-types";
import { utcCalendarKey } from "./pto-calendar-policy";

export type BalanceRead = Pick<
  PtoSummaryApiShape,
  "balanceHours" | "balanceAsOfDate"
>;
export type Statement = { asOfDate: Date; hours: number };

export function balanceRead(row: Statement | null): BalanceRead {
  return {
    balanceHours: row?.hours ?? null,
    balanceAsOfDate: row ? utcCalendarKey(row.asOfDate) : null,
  };
}

/**
 * QA oracle for a complete synthetic history belonging to one employee.
 * Compare the two fields the service actually returns. An exact display
 * match does not uniquely identify a row if a second row projects to it.
 */
export function checkPtoRead(
  rows: readonly Statement[],
  cutoff: Date,
  observed: BalanceRead,
) {
  const instants = new Set<number>();
  if (!Number.isFinite(cutoff.getTime())) throw new Error("Invalid read time");
  for (const row of rows) {
    const t = row.asOfDate.getTime();
    if (!Number.isFinite(t) || !Number.isFinite(row.hours) || instants.has(t))
      throw new Error("Use finite hours and distinct valid statement times");
    instants.add(t);
  }
  // Independent of the candidate selector. A statement takes effect at its timestamp.
  const ordered = [...rows].sort(
    (a, b) => b.asOfDate.getTime() - a.asOfDate.getTime(),
  );
  const expected = balanceRead(
    ordered.find((row) => row.asOfDate <= cutoff) ?? null,
  );
  const possibleTimes = ordered
    .filter(
      (row) =>
        row.hours === observed.balanceHours &&
        utcCalendarKey(row.asOfDate) === observed.balanceAsOfDate,
    )
    .map((row) => row.asOfDate.toISOString());
  const result =
    expected.balanceHours !== observed.balanceHours
      ? "wrong-hours"
      : expected.balanceAsOfDate !== observed.balanceAsOfDate
        ? "wrong-day"
        : possibleTimes.length > 1
          ? "trace-required"
          : "match";
  // Do not retain unrelated fields such as recent activity from a full API response.
  const { balanceHours, balanceAsOfDate } = observed;
  return {
    observed: { balanceHours, balanceAsOfDate },
    expected,
    possibleTimes,
    result,
  } as const;
}
