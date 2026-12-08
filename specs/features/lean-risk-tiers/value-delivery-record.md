# Lean risk tiers and dependency audit

[PR 246](https://github.com/SafetyMP/HR-ERP/pull/246) connects the T0–T4 classifier to the order generated from Lean. Its local verification uses Node 22 and npm 10.

| Acceptance criterion | Verification |
| --- | --- |
| Overlapping minimum tiers preserve the stronger tier, regardless of ordering or grouping. | `npm run verify:lean` checks the finite-domain proofs and exact generated module. The classifier test exercises all 25 input pairs. |
| The npm graph passes the demo and web advisory thresholds after a clean install. | `npm audit --audit-level=low` and the high-threshold check in `./scripts/harness/verify.sh` reported zero vulnerabilities on December 8, 2026. |
| The application still builds and the existing test suites pass. | The local harness passed the production build, 282 unit/integration tests, 9 UI tests and 16 payroll tests. Ten tests were skipped in the local run. Hosted workflows cover the PostgreSQL and browser paths. |

The security review traced the audit findings to cross-spawn, ws, minimatch and tar, including findings attributed to dependent packages. The manifest keeps the legacy minimatch major for its existing callers. The npm bundle patch now takes its tar version from the direct dependency declaration. The audit thresholds and the package manager remain in place.

The review covers dependency selection and review-tier aggregation. Payroll calculations, employee data, access-control policy, reviewer identity and legal obligations are outside the scope of these changes.
