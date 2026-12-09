import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { generateFilingArtifact } from "@/lib/payroll/payroll-filing-service";
import type { AuthContext } from "@/lib/security/auth-context";

describe.skipIf(!process.env.DATABASE_URL)("payroll filing denominations in PostgreSQL", () => {
  it.each(["US", "GB"])("rejects mixed currencies within and across instructions for %s", async country => {
    const tenantId = randomUUID();
    const periodId = randomUUID();
    const primary = country === "US" ? "USD" : "GBP";
    const other = country === "US" ? "GBP" : "USD";
    const auth: AuthContext = {
      tenantId, subjectId: randomUUID(), roles: ["payroll_admin"], mfaLevel: "step_up",
      correlationId: randomUUID(),
    };
    const scoped = <T>(action: (tx: Prisma.TransactionClient) => Promise<T>) => prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      return action(tx);
    });

    const { second, deduction } = await scoped(async tx => {
      await tx.organization.create({ data: { id: tenantId, name: "Filing fixture", jurisdictionCountry: country } });
      await tx.payrollPeriod.create({ data: {
        id: periodId, tenantId, status: "LOCKED", startDate: new Date("2026-01-01"), endDate: new Date("2026-01-15"),
      } });
      const first = await tx.paymentInstruction.create({ data: {
        tenantId, employeeId: randomUUID(), payrollPeriodId: periodId,
        lines: { create: { lineType: "SALARY", amountMinor: 120, currencyCode: primary } },
      } });
      const deduction = await tx.payoutLine.create({ data: {
        paymentInstructionId: first.id, lineType: "TAX_WITHHOLDING", amountMinor: 20, currencyCode: primary,
      } });
      const second = await tx.paymentInstruction.create({ data: {
        tenantId, employeeId: randomUUID(), payrollPeriodId: periodId,
        lines: { create: { lineType: "SALARY", amountMinor: 50, currencyCode: other } },
      } });
      return { second, deduction };
    });
    async function expectNoFiling() {
      await expect(generateFilingArtifact(auth, periodId)).rejects.toMatchObject({
        status: 409, message: "filing_requires_known_amounts_in_one_currency",
      });
      await scoped(async tx => {
        expect(await tx.payrollFilingArtifact.count({ where: { payrollPeriodId: periodId } })).toBe(0);
        expect(await tx.integrationOutbox.count({ where: { tenantId } })).toBe(0);
        expect((await tx.payrollPeriod.findUniqueOrThrow({ where: { id: periodId } })).status).toBe("LOCKED");
      });
    }
    try {
      await expectNoFiling();
      await scoped(async tx => {
        await tx.payoutLine.updateMany({ where: { paymentInstructionId: second.id }, data: { currencyCode: primary } });
        await tx.payoutLine.update({ where: { id: deduction.id }, data: { currencyCode: other } });
      });
      await expectNoFiling();
      await scoped(tx => tx.payoutLine.update({ where: { id: deduction.id }, data: {
        currencyCode: primary, amountMinor: null, allocationBasisPoints: 1000,
      } }));
      await expectNoFiling();
      await scoped(tx => tx.payoutLine.update({ where: { id: deduction.id }, data: {
        amountMinor: 20, allocationBasisPoints: null,
      } }));
      const artifact = await generateFilingArtifact(auth, periodId);
      expect(artifact.jurisdiction).toBe(country);
      expect(artifact.payload.totalNetPayMinor).toBe(150);
      await scoped(async tx => {
        expect(await tx.payrollFilingArtifact.count({ where: { payrollPeriodId: periodId } })).toBe(1);
        expect(await tx.integrationOutbox.count({ where: { tenantId } })).toBe(1);
      });
    } finally {
      await scoped(async tx => {
        await tx.integrationOutbox.deleteMany({ where: { tenantId } });
        await tx.organization.delete({ where: { id: tenantId } });
      });
    }
  });
});
