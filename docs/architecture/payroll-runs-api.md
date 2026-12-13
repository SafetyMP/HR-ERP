# Payroll run HTTP guide

This guide covers three routes in the Next.js HR fixture. Use synthetic data only. A POST writes payroll records, including payment instructions when a calculation succeeds.

## Choose a route

| Method and path | Permission | Minimum MFA | Success |
| --- | --- | --- | --- |
| `GET /api/v1/payroll/runs` | `payroll:run_read` | `standard` | 200, up to 100 periods for the current tenant |
| `POST /api/v1/payroll/runs` | `payroll:run_execute` | `step_up` | 201, run summary |
| `GET /api/v1/payroll/runs/{periodId}` | `payroll:run_read` | `standard` | 200, one period with payment instructions |

The [request authenticator](../../lib/security/request-auth.ts) accepts the [session cookie](../../lib/auth/session-cookie.ts) or a bearer JWT where enabled. Production rejects bearer headers by default. The [route policies](../../lib/security/route-policies.ts) classify all three routes as confidential. The server takes the tenant from the authenticated session or token.

[Responses](../../lib/api/v1/http.ts) include an `x-correlation-id` header. JSON success bodies have `apiVersion` set to `"v1"` and a `data` object. Errors carry an `error` object with `code`, `message` and optional `details`.

## List periods

The [collection GET](../../src/app/api/v1/payroll/runs/route.ts) sorts by end date descending and then start date descending. Use a returned `payrollPeriodId` as the detail route's `periodId` or in a run request. A synthetic response with one period follows.

```json
{
  "apiVersion": "v1",
  "data": {
    "runs": [
      {
        "payrollPeriodId": "00000000-0000-4000-8000-000000000001",
        "startDate": "2026-01-01",
        "endDate": "2026-01-31",
        "label": null,
        "status": "OPEN",
        "paymentInstructionCount": 0
      }
    ]
  }
}
```

## Execute a run

Send JSON to the [collection POST](../../src/app/api/v1/payroll/runs/route.ts). This example limits the run to one synthetic employee.

```json
{
  "payrollPeriodId": "00000000-0000-4000-8000-000000000001",
  "employeeIds": ["00000000-0000-4000-8000-000000000002"],
  "reissue": false
}
```

- `payrollPeriodId` is a required UUID.
- `employeeIds` accepts at most 10,000 UUIDs. **Omitting it or sending an empty array selects all tenant employees** in the [default employee reader](../../lib/payroll/ports/monolith-prisma.ts). Check the list before sending.
- `reissue` defaults to `false`. The [run implementation](../../lib/payroll/run-payroll.ts) skips existing instructions by default. When reissuing, it reuses the instruction ID, updates the memo and replaces the payout lines.

The summary includes `payrollPeriodId`, `tenantId`, `startDate`, `endDate`, `reissue`, `totalEmployees`, `computed`, `skipped`, `withoutCompensation` and `results`. Each result has an `employeeId`, `paymentInstructionId`, `inputsFingerprintSha256`, `netPayMinor`, `currencyCode` and `status`.

Check each result's status before interpreting the amount. Both `computed` and `reissued` count toward `computed`. The `skipped_existing` and `no_compensation` results use zero for `netPayMinor` and an empty fingerprint. The latter also has an empty instruction ID.

## Inspect a period

Use the period UUID in the [detail GET](../../src/app/api/v1/payroll/runs/%5BperiodId%5D/route.ts). The response's `data` contains `payrollPeriodId`, `startDate`, `endDate`, `label`, `status`, `lockedAt`, `openExceptionCount` and `paymentInstructions`. The [period status](../../prisma/schema.prisma) is `OPEN`, `COMPUTED`, `LOCKED` or `ARTIFACT_GENERATED`. A lock timestamp, when present, uses ISO 8601.

Each instruction contains `paymentInstructionId`, `employeeId`, `employeeName`, `memo` and `lines`. Each line contains `lineType`, `sortOrder`, `amountMinor` and `currencyCode`. The label, lock timestamp, memo, amount and currency can be null.

## Handle errors

Common [response codes](../../lib/api/v1/errors.ts) include 400 for an invalid run body, 401 for missing or invalid authentication, 403 for insufficient access and 404 for a missing period. The [period guard](../../lib/payroll/payroll-period-lifecycle.ts) returns 409 with `conflict` and `payroll_period_locked` when a POST targets a [closed period](../../lib/payroll/period-close.generated.ts) (`LOCKED` or `ARTIFACT_GENERATED`). Unexpected server errors return 500 with `internal_error`. Retain the correlation ID for investigation.

## Compare the OpenAPI files

[Core HR v1](../../contracts/openapi/core-hr-v1.yaml) describes the current application under `/api/v1`. Its POST summary calls the MFA level `elevated`, while the policy uses `step_up`. The request descriptions omit the empty-list behavior and describe reissue as replacing instructions. The operation omits the 409 response. Its list and detail schemas omit period status, and the detail schema also omits the lock timestamp and open exception count.

The [Payroll v1 stub](../../contracts/openapi/payroll-v1.yaml) sketches a future extraction. It omits the collection GET and shows POST success as 200. The current handler returns 201. [ADR 0012](../../specs/alignment/decisions/0012-payroll-db-extraction.md) covers the persistence transition. See [contract versioning](../../contracts/README.md) before changing a schema.
