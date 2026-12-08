import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { patchManagerTeamTimeOffDecision } from "@/lib/leave/manager-team-time-off-service";
import { prisma } from "@/lib/prisma";
import type { AuthContext } from "@/lib/security/auth-context";

describe.skipIf(!process.env.DATABASE_URL)("manager leave decision in PostgreSQL", () => {
  it("stores exactly one final decision across competing manager submissions", async () => {
    const tenantId = randomUUID();
    const managerId = randomUUID();
    const employeeId = randomUUID();
    const requestId = randomUUID();
    const auth: AuthContext = {
      subjectId: managerId, subjectEmployeeId: managerId, tenantId, roles: ["manager"],
      mfaLevel: "standard", correlationId: randomUUID(),
    };
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      await tx.organization.create({ data: { id: tenantId, name: "Leave decision test" } });
      await tx.employee.create({ data: {
        id: managerId, tenantId, firstName: "Test", lastName: "Manager", email: `${managerId}@example.com`,
      } });
      await tx.employee.create({ data: {
        id: employeeId, managerId, tenantId, firstName: "Test", lastName: "Employee",
        email: `${employeeId}@example.com`,
      } });
      await tx.timeOffRequest.create({ data: {
        id: requestId, tenantId, employeeId,
        startDate: new Date("2026-06-01"), endDate: new Date("2026-06-02"),
      } });
    });
    try {
      const decisions = ["APPROVED", "DENIED"] as const;
      const results = await Promise.allSettled(decisions.map((decision) =>
        patchManagerTeamTimeOffDecision(auth, { requestId, decision, note: decision })));
      const winners = results.filter((r) => r.status === "fulfilled");
      const losers = results.filter((r) => r.status === "rejected");
      expect(winners).toHaveLength(1);
      expect(losers).toHaveLength(1);
      expect(losers[0].reason).toMatchObject({ status: 400, message: "leave_decision_already_final" });
      const stored = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        return tx.timeOffRequest.findUniqueOrThrow({ where: { id: requestId } });
      });
      expect(stored.status).toBe(winners[0].value.status);
      expect(stored.decisionNote).toBe(stored.status);
      expect(stored.decidedByEmployeeId).toBe(managerId);
    } finally {
      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        await tx.timeOffRequest.deleteMany({ where: { tenantId } });
        await tx.employee.deleteMany({ where: { tenantId } });
        await tx.organization.delete({ where: { id: tenantId } });
      });
    }
  });
});
