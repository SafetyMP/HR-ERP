import type { PayrollPeriodStatus } from "@/app/generated/prisma/client";

import { ApiError } from "@/lib/api/v1/errors";

import { payrollLock, permitsPayRun } from "./period-close.generated";

export function assertPeriodAllowsPayRun(status: PayrollPeriodStatus): void {
  if (!permitsPayRun[status]) {
    throw new ApiError(409, {
      code: "conflict",
      message: "payroll_period_locked",
    });
  }
}

export function statusAfterPayRun(
  computedCount: number,
  current: PayrollPeriodStatus,
): PayrollPeriodStatus {
  if (!permitsPayRun[current]) {
    return current;
  }
  if (computedCount > 0) {
    return "COMPUTED";
  }
  return current === "OPEN" ? "OPEN" : current;
}

export function statusAfterLock(): PayrollPeriodStatus {
  return payrollLock.to;
}

export function statusAfterArtifact(): PayrollPeriodStatus {
  return "ARTIFACT_GENERATED";
}
