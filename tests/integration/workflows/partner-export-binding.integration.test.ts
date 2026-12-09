import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { withTenantTransaction } from "@/lib/security/with-tenant-transaction";
import type { AuthContext } from "@/lib/security/auth-context";
import { processPayrollPartnerExport } from "@/lib/integrations/vendors/phase-c-handlers";
import { triggerPayrollPartnerExport } from "@/lib/payroll/partner-export-service";
import { encryptTokenBundle } from "@/lib/integrations/crypto/tokens";
import { stableExportId } from "@/lib/integrations/instances-service";
import { hashFilingPayload } from "@/lib/payroll/filing-artifact-hash";
import { deliverWebhookHttp } from "@/lib/webhooks/deliver-http";
import { enqueueIntegrationJob } from "@/lib/integrations/queue/integration-queue";

vi.mock("@/lib/webhooks/deliver-http", () => ({ deliverWebhookHttp: vi.fn() }));
vi.mock("@/lib/integrations/queue/integration-queue", () => ({ enqueueIntegrationJob: vi.fn() }));

describe.skipIf(!process.env.DATABASE_URL)("payroll partner export identity", () => {
  it("rejects a changed reservation or job before a partner call", async () => {
    const tenantId = randomUUID(), period = randomUUID(), other = randomUUID();
    const integrationId = randomUUID(), exportRowId = randomUUID(), correlationId = randomUUID();
    const payload = { payrollPeriodId: period, totalNetPayMinor: 100 };
    const hash = hashFilingPayload(payload);
    const exportId = stableExportId({ tenantId, integrationId, payrollPeriodId: period, payloadHash: hash });
    const auth: AuthContext = { tenantId, subjectId: randomUUID(), roles: ["payroll_admin"], mfaLevel: "step_up", correlationId };
    vi.stubEnv("INTEGRATION_SECRET_KEY", "synthetic-partner-test-key");
    vi.stubEnv("INTEGRATION_DELIVERY_HOST_ALLOWLIST", "fixture.example");
    vi.mocked(deliverWebhookHttp).mockResolvedValue({ ok: true, statusCode: 200, errorMessage: null });
    try {
      const ids = await withTenantTransaction(prisma, tenantId, async tx => {
        await tx.organization.create({ data: { id: tenantId, name: "Synthetic partner export" } });
        for (const id of [period, other]) {
          await tx.payrollPeriod.create({ data: { id, tenantId, status: "ARTIFACT_GENERATED", startDate: new Date("2026-01-01"), endDate: new Date("2026-01-15") } });
        }
        await tx.integrationInstance.create({ data: { id: integrationId, tenantId, vendorKey: "payroll_partner",
          configJson: { targetUrl: "https://fixture.example/export" },
          encryptedTokenBundle: encryptTokenBundle("synthetic-partner-test-key", { accessToken: "fixture", expiresAtIso: "2030-01-01T00:00:00Z" }),
        } });
        await tx.payrollPartnerExport.create({ data: { id: exportRowId, tenantId, integrationId, payrollPeriodId: period, exportId, payloadHash: hash } });
        const make = (rowPeriod: string, bodyPeriod: string, amount: number, digest: string, date: string) =>
          tx.payrollFilingArtifact.create({ data: { tenantId, payrollPeriodId: rowPeriod, jurisdiction: "US", versionId: "us_filing_v1:fixture",
            generatedAt: new Date(date), payloadHash: digest, payloadJson: { payrollPeriodId: bodyPeriod, totalNetPayMinor: amount },
          } });
        const original = await make(period, period, 100, hash, "2026-02-01");
        const otherRow = await make(other, other, 100, hash, "2026-02-02");
        const otherBody = await make(period, other, 100, hash, "2026-02-02");
        const replacement = await make(period, period, 101, hashFilingPayload({ ...payload, totalNetPayMinor: 101 }), "2026-02-03");
        return { valid: original.id, mismatches: [otherRow.id, otherBody.id, replacement.id] };
      });
      const run = (filingArtifactId: string) => processPayrollPartnerExport({ exportRowId, payrollPeriodId: period, filingArtifactId, tenantId, correlationId });
      for (const id of ids.mismatches) await expect(run(id)).rejects.toMatchObject({ message: "partner_export_artifact_mismatch", failureClass: "fatal" });
      await expect(triggerPayrollPartnerExport(auth, period)).rejects.toMatchObject({ status: 409, message: "partner_export_artifact_mismatch" });
      expect(enqueueIntegrationJob).not.toHaveBeenCalled();
      expect(deliverWebhookHttp).not.toHaveBeenCalled();
      await run(ids.valid);
      await run(ids.valid);
      expect(deliverWebhookHttp).toHaveBeenCalledTimes(1);
      expect(vi.mocked(deliverWebhookHttp).mock.calls[0]![0].payload).toMatchObject({ exportId, payrollPeriodId: period, payloadHash: hash, filingArtifact: payload });
      await expect(triggerPayrollPartnerExport(auth, period)).rejects.toMatchObject({ status: 409 });
      const stored = await withTenantTransaction(prisma, tenantId, tx => tx.payrollPartnerExport.findUniqueOrThrow({ where: { id: exportRowId } }));
      expect(stored.status).toBe("SUCCESS");
    } finally {
      vi.unstubAllEnvs();
      await withTenantTransaction(prisma, tenantId, async tx => {
        await tx.integrationInstance.deleteMany({ where: { tenantId } });
        await tx.organization.deleteMany({ where: { id: tenantId } });
      });
    }
  });
});
