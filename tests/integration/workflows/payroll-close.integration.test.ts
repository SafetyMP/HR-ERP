import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { describe, expect, it } from "vitest";

import { lockPayrollPeriod } from "@/lib/payroll/payroll-filing-service";
import { runPayroll } from "@/lib/payroll/run-payroll";
import { createMonolithPayrollPorts } from "@/lib/payroll/ports/monolith-prisma";
import { prisma } from "@/lib/prisma";
import type { AuthContext } from "@/lib/security/auth-context";

describe.skipIf(!process.env.DATABASE_URL)("payroll period close in PostgreSQL", () => {
  it("records one closer and one lock event while two admins compete", async () => {
    const tenantId = randomUUID();
    const id = randomUUID();
    const admins: AuthContext[] = [randomUUID(), randomUUID()].map(subjectId => ({
      subjectId, tenantId, roles: ["payroll_admin"], mfaLevel: "step_up", correlationId: randomUUID(),
    }));
    await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      await tx.organization.create({ data: { id: tenantId, name: "Payroll close test" } });
      await tx.payrollPeriod.create({ data: {
        id, tenantId, startDate: new Date("2026-11-01"), endDate: new Date("2026-11-30"),
      } });
    });

    try {
      await expect(lockPayrollPeriod(admins[0], id)).rejects.toMatchObject({
        status: 409, message: "payroll_period_not_computed",
      });
      await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        await tx.payrollPeriod.update({ where: { id }, data: { status: "COMPUTED" } });
      });

      // Hold the row while both transactions arrive; otherwise even a read/check/write
      // implementation can appear correct if one request finishes before the other starts.
      const { attempts } = await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        await tx.$queryRaw`SELECT id FROM payroll_periods WHERE id = ${id} FOR UPDATE`;
        const attempts = Promise.allSettled(admins.map(auth => lockPayrollPeriod(auth, id)));
        const deadline = Date.now() + 3500;
        while (true) {
          await tx.$executeRaw`SELECT pg_stat_clear_snapshot()`;
          const [row] = await tx.$queryRaw<Array<{ blocked: number }>>`
            WITH RECURSIVE waiters(pid) AS (
              SELECT pg_backend_pid()
              UNION
              SELECT a.pid FROM pg_stat_activity a JOIN waiters w ON w.pid = ANY(pg_blocking_pids(a.pid))
            ) SELECT (count(*) - 1)::int AS blocked FROM waiters`;
          if (row.blocked === 2) break;
          expect(Date.now(), "two waiting close requests").toBeLessThan(deadline);
          await delay(20);
        }
        return { attempts };
      });
      const results = await attempts;
      const winner = results.findIndex(r => r.status === "fulfilled");
      expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
      expect(results.find(r => r.status === "rejected")).toMatchObject({
        reason: { status: 409, message: "payroll_period_already_locked" },
      });
      await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        const period = await tx.payrollPeriod.findUniqueOrThrow({ where: { id } });
        expect(period).toMatchObject({ status: "LOCKED", lockedBySubjectId: admins[winner].subjectId });
        expect(await tx.integrationOutbox.count({
          where: { tenantId, jobType: "domain.payroll:payroll.period.locked" },
        })).toBe(1);
        await tx.payrollPeriod.update({ where: { id }, data: { status: "ARTIFACT_GENERATED" } });
      });
      await expect(lockPayrollPeriod(admins[0], id)).rejects.toMatchObject({
        status: 409, message: "payroll_period_already_locked",
      });
    } finally {
      await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        await tx.integrationOutbox.deleteMany({ where: { tenantId } });
        await tx.organization.delete({ where: { id: tenantId } });
      });
    }
  });
  it("waits for an admitted rerun to commit before closing a computed period", async () => {
    const tenantId = randomUUID();
    const id = randomUUID();
    const auth: AuthContext = {
      tenantId, subjectId: randomUUID(), correlationId: randomUUID(),
      roles: ["payroll_admin"], mfaLevel: "step_up",
    };
    await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      await tx.organization.create({ data: { id: tenantId, name: "Payroll rerun race" } });
      await tx.payrollPeriod.create({ data: {
        id, tenantId, status: "COMPUTED",
        startDate: new Date("2026-11-01"), endDate: new Date("2026-11-30"),
      } });
    });

    let close: ReturnType<typeof lockPayrollPeriod> | undefined;
    try {
      await runPayroll(auth, {
        payrollPeriodId: id,
        coreHrRead: {
          ...createMonolithPayrollPorts().coreHrRead,
          async listEmployeesForPayRun(tx) {
            close = lockPayrollPeriod(auth, id);
            const deadline = Date.now() + 3500;
            while (true) {
              await tx.$executeRaw`SELECT pg_stat_clear_snapshot()`;
              const [row] = await tx.$queryRaw<Array<{ waiting: boolean }>>`
                SELECT EXISTS (
                  SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid))
                ) AS waiting`;
              if (row.waiting) break;
              expect(Date.now(), "close must wait for the admitted run").toBeLessThan(deadline);
              await delay(20);
            }
            return [];
          },
        },
      });
      await expect(close).resolves.toMatchObject({ status: "LOCKED" });
      await expect(runPayroll(auth, { payrollPeriodId: id })).rejects.toMatchObject({
        status: 409, message: "payroll_period_locked",
      });
    } finally {
      await close?.catch(() => undefined);
      await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
        await tx.integrationOutbox.deleteMany({ where: { tenantId } });
        await tx.organization.delete({ where: { id: tenantId } });
      });
    }
  });

});
