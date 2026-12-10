import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
});
