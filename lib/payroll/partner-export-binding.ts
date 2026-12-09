import { stableExportId } from "@/lib/integrations/instances-service";
import { admitsPartnerArtifact } from "./export-binding.generated";

type Reservation = {
  tenantId: string;
  integrationId: string;
  payrollPeriodId: string;
  exportId: string;
  payloadHash: string;
};

export function matchesPartnerArtifact(
  reservation: Reservation,
  artifact: { payrollPeriodId: string; payloadHash: string; payloadJson: unknown },
): boolean {
  const body = artifact.payloadJson;
  const bodyPeriod = body && typeof body === "object" && "payrollPeriodId" in body
    ? body.payrollPeriodId : undefined;
  const expectedExportId = stableExportId({
    tenantId: reservation.tenantId,
    integrationId: reservation.integrationId,
    payrollPeriodId: artifact.payrollPeriodId,
    payloadHash: artifact.payloadHash,
  });
  return admitsPartnerArtifact(
    reservation.payrollPeriodId, reservation.payloadHash, reservation.exportId,
    artifact.payrollPeriodId, bodyPeriod, artifact.payloadHash, expectedExportId,
  );
}
