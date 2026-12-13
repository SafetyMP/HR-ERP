import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkPtoRead } from "@/lib/qa/pto-release-check";
import { noon, replayPto, samples } from "../../demo/app/pto-replay";
import type { AuthContext } from "@/lib/security/auth-context";

const db = vi.hoisted(() => ({
  employee: { findFirst: vi.fn() },
  ptoBalance: { findFirst: vi.fn() },
  ptoRequest: { findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/security/with-authorized-transaction", () => ({
  withAuthorizedTransaction: (
    _prisma: unknown,
    _auth: unknown,
    _options: unknown,
    read: (tx: typeof db) => unknown,
  ) => read(db),
}));

import { getPtoSummary } from "@/lib/pto/get-pto-summary";

const auth = {
  tenantId: "tenant-fixture",
  subjectEmployeeId: "employee-fixture",
} as AuthContext;
const now = new Date("2026-12-10T12:00:00.000Z");

describe("employee PTO statement", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Date, "now").mockReturnValue(now.valueOf());
    db.employee.findFirst.mockResolvedValue({ id: auth.subjectEmployeeId });
    db.ptoRequest.findMany.mockResolvedValue([
      { requestDate: new Date("2026-12-02T00:00:00Z") },
    ]);
  });

  afterEach(() => vi.restoreAllMocks());

  it("selects the newest effective statement rather than a future-dated record", async () => {
    const future = {
      balanceHours: 88,
      asOfDate: new Date("2026-12-14T00:00:00Z"),
    };
    const current = { balanceHours: 72, asOfDate: now };
    db.ptoBalance.findFirst.mockImplementation(({ where }) =>
      [future, current].find(
        (row) => !where.asOfDate || row.asOfDate <= where.asOfDate.lte,
      ),
    );
    await expect(getPtoSummary(auth)).resolves.toEqual({
      balanceHours: 72,
      balanceAsOfDate: "2026-12-10",
      recentTimeOff: [{ requestDate: "2026-12-02" }],
    });
    expect(db.ptoBalance.findFirst).toHaveBeenCalledWith({
      where: { employeeId: auth.subjectEmployeeId, asOfDate: { lte: now } },
      orderBy: [{ asOfDate: "desc" }, { id: "desc" }],
    });
  });
  it("omits a future-only statement but retains recorded activity", async () => {
    const future = {
      balanceHours: 88,
      asOfDate: new Date("2026-12-14T00:00:00Z"),
    };
    db.ptoBalance.findFirst.mockImplementation(({ where }) =>
      future.asOfDate <= where.asOfDate.lte ? future : null,
    );
    await expect(getPtoSummary(auth)).resolves.toEqual({
      balanceHours: null,
      balanceAsOfDate: null,
      recentTimeOff: [{ requestDate: "2026-12-02" }],
    });
  });

  it("does not confuse an effective zero with a missing statement", async () => {
    db.ptoBalance.findFirst.mockResolvedValue({
      balanceHours: 0,
      asOfDate: now,
    });
    await expect(getPtoSummary(auth)).resolves.toMatchObject({
      balanceHours: 0,
      balanceAsOfDate: "2026-12-10",
    });
  });

  for (const [scenario, { rows }] of Object.entries(samples)) {
    it.each([-1, 0, 1])(
      `checks the service fields for ${scenario} at noon + %d ms`,
      async (offset) => {
        const cutoff = new Date(noon.getTime() + offset);
        vi.mocked(Date.now).mockReturnValue(cutoff.getTime());
        db.ptoBalance.findFirst.mockImplementation(({ where }) => {
          const selected = [...rows]
            .reverse()
            .find((row) => row.asOfDate <= where.asOfDate.lte);
          return (
            selected && {
              asOfDate: selected.asOfDate,
              balanceHours: selected.hours,
            }
          );
        });
        const response = await getPtoSummary(auth);
        const actual = checkPtoRead(rows, cutoff, response);
        expect(actual).toEqual(replayPto(rows, cutoff, "B"));
        expect(actual.result).toBe(
          scenario === "twin" ? "trace-required" : "match",
        );
        expect(actual.observed).not.toHaveProperty("recentTimeOff");
      },
    );
  }
});
