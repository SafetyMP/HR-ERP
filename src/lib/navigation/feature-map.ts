// This is a curated source map, not a list of endpoints to call.
// tests/unit/technical-coverage.test.ts checks it against the application tree.
export type Feature = {
  id: string;
  area: string;
  title: string;
  runtime: string;
  summary: string;
  check: string;
  code: string[];
  verification: string[];
  entries: string[];
};

export const features: Feature[] = [
  {
    id: "review",
    area: "Review controls",
    title: "Change risk and ownership",
    runtime: "Local CLI",
    summary:
      "The manifest maps files to a minimum T0–T4 tier. The QA worksheet separately suggests checks for known paths. An unknown path still needs review.",
    check:
      "Run npm run review:change on a branch. Compare the assigned owners with npm run governance:plan and inspect unmapped files.",
    code: [
      "scripts/review-change.ts",
      "scripts/governance-manifest.mjs",
      ".cursor/governance/governance-manifest.yaml",
      "formal/RiskTiers.lean",
      "lib/qa/change-review.ts",
      "scripts/governance-risk-tiers.generated.mjs",
    ],
    verification: [
      "tests/unit/change-review.test.ts",
      "tests/unit/governance/risk-tiers.test.ts",
    ],
    entries: [],
  },
  {
    id: "handoff",
    area: "Review controls",
    title: "Handoffs and evidence",
    runtime: "Local CLI",
    summary:
      "The strict gate checks handoff scope, role dependencies, PR text and evidence records. Hook modes and learning reports are separate from merge approval.",
    check:
      "Compare a changed path with the proposed handoff, then run npm run governance:ci. Inspect the evidence bundle and any uncovered lanes.",
    code: [
      "scripts/governance-lint.mjs",
      "scripts/governance-handoff-lib.mjs",
      "scripts/governance-evidence.mjs",
      "scripts/governance-learning.mjs",
      "scripts/governance-audit.mjs",
      "scripts/governance-handoff-match.mjs",
      "scripts/governance-enforcement-profile.mjs",
      ".cursor/hooks/lib.mjs",
      "scripts/governance-cloud-session.mjs",
      "scripts/governance-generate-pr-body.mjs",
    ],
    verification: [
      "tests/unit/governance/governance-handoff-match.test.ts",
      "tests/unit/governance/enforcement-profile.test.ts",
      "scripts/governance-sync-agent-rules.mjs",
    ],
    entries: [],
  },
  {
    id: "qa",
    area: "Review controls",
    title: "Fixture lab and replay",
    runtime: "Browser + local CLI",
    summary:
      "The leave planner and older QA exercises use synthetic records. Local tools seed scenario batches, coordinate simultaneous reads and replay bounded historical cases.",
    check:
      "Compare two identical readings across noon in Balance replay. Check the CLI test for rejection of modified evidence.",
    code: [
      "demo/app/leave-planner.tsx",
      "demo/app/leave-inspector.tsx",
      "demo/app/payroll-close-model.ts",
      "lib/qa/parallel-same-instant.ts",
      "scripts/qa-generate-fixture-batch.ts",
      "scripts/qa-print-failure-envelope.sh",
      "lib/qa/leave-plan.ts",
      "demo/app/pto-replay.ts",
    ],
    verification: [
      "tests/unit/leave-case-replay.test.ts",
      "tests/unit/domain/temporal-barrier.test.ts",
      "tests/demo/static-demo.spec.ts",
    ],
    entries: ["src/app/qa-lab/page.tsx"],
  },
  {
    id: "proposals",
    area: "Review controls",
    title: "AI proposals and human review",
    runtime: "Application + database",
    summary:
      "A proposed employment action enters human review. Execution requires the approved action type and tenant, checks prior execution and records an audit event.",
    check:
      "Trace a screening proposal to the execution guard. Verify a rejected or differently typed action cannot advance. The linked test covers state transitions only. Check authorization and execution separately.",
    code: [
      "lib/governance/proposals.ts",
      "lib/governance/hitl.ts",
      "lib/governance/high-stakes.ts",
      "lib/governance/audit.ts",
      "lib/governance/explanations.ts",
    ],
    verification: ["tests/unit/technical-coverage.test.ts"],
    entries: [
      "src/app/api/governance/proposals/[id]/execute/route.ts",
      "src/app/api/governance/proposals/[id]/route.ts",
      "src/app/api/governance/proposals/route.ts",
    ],
  },
  {
    id: "copilot",
    area: "Review controls",
    title: "Copilot tool contracts",
    runtime: "Local scaffold",
    summary:
      "Three read-only MCP descriptors cover employee summary, paystub status and leave balance. The local stdio transport validates schemas. It does not provide live employee access here.",
    check:
      "Compare tools/list with the catalog and inspect the denied tools/call case. The shadow policy check does not establish runtime enforcement.",
    code: [
      "lib/copilot/mcp-tools.ts",
      "scripts/copilot-mcp-server.ts",
      "lib/copilot/governance/policy.cedar",
      "scripts/protect-mcp-shadow-check.mjs",
    ],
    verification: [
      "tests/unit/copilot/mcp-server.test.ts",
      "tests/unit/copilot/mcp-tools.test.ts",
    ],
    entries: [],
  },
  {
    id: "directory",
    area: "People and HR",
    title: "Employee records and organization",
    runtime: "Application + database",
    summary:
      "Core HR owns employee, department and job-role reads and writes. The employee portal derives an organization view from scoped records.",
    check:
      "Inspect a role change in the Core HR suite. Check that a second tenant cannot read the same employee ID.",
    code: [
      "lib/core-hr/employees.ts",
      "lib/core-hr/writes.ts",
      "lib/core-hr/departments.ts",
      "lib/core-hr/job-roles.ts",
      "lib/org/get-organization-context.ts",
      "lib/employees/public-profile.ts",
    ],
    verification: [
      "scripts/core-hr-postgres-suite.ts",
      "tests/integration/security/employee-rls-cross-tenant.integration.test.ts",
    ],
    entries: [
      "src/app/api/v1/departments/[departmentId]/route.ts",
      "src/app/api/v1/departments/route.ts",
      "src/app/api/v1/employees/[employeeId]/route.ts",
      "src/app/api/v1/employees/route.ts",
      "src/app/api/v1/job-roles/[jobRoleId]/route.ts",
      "src/app/api/v1/job-roles/route.ts",
      "src/app/api/v1/me/organization/context/route.ts",
      "src/app/employee/organization/page.tsx",
      "src/app/examples/org/page.tsx",
    ],
  },
  {
    id: "profile",
    area: "People and HR",
    title: "Self-service and profile",
    runtime: "Application + database",
    summary:
      "The employee shell prefetches summaries. Profile edits use an explicit field policy and patch schema. Navigation remains usable if a summary fails.",
    check:
      "Follow a valid contact edit and a rejected field through the schema. Compare keyboard search with the failed-summary test.",
    code: [
      "src/lib/ess/prefetch-me-reads.ts",
      "src/lib/navigation/role-nav.ts",
      "lib/ess/server-session-auth.ts",
      "lib/profile/profile-field-policy.ts",
      "lib/profile/patch-my-profile.ts",
    ],
    verification: [
      "tests/profile-patch-schema.test.ts",
      "tests/e2e/navigation-redesign.spec.ts",
    ],
    entries: [
      "src/app/api/v1/me/profile/route.ts",
      "src/app/employee/page.tsx",
      "src/app/employee/profile/page.tsx",
    ],
  },
  {
    id: "lifecycle",
    area: "People and HR",
    title: "Joining and leaving",
    runtime: "Application + database",
    summary:
      "HR maintains onboarding templates and assigns tasks. Employee checklists expose onboarding and separation progress separately.",
    check:
      "Compare a template assignment and a completed task for one employee. Inspect separation handling separately because the browser test covers onboarding.",
    code: [
      "lib/onboarding/onboarding-templates-service.ts",
      "lib/onboarding/onboarding-tasks-service.ts",
      "lib/separation/separation-tasks-service.ts",
    ],
    verification: ["tests/e2e/onboarding-feature-009.spec.ts"],
    entries: [
      "src/app/api/v1/hr/onboarding/apply-template/route.ts",
      "src/app/api/v1/hr/onboarding/templates/route.ts",
      "src/app/api/v1/me/onboarding/tasks/route.ts",
      "src/app/api/v1/me/separation/tasks/route.ts",
      "src/app/employee/leaving/page.tsx",
      "src/app/employee/onboarding/page.tsx",
      "src/app/examples/onboarding/page.tsx",
      "src/app/hr/onboarding-templates/page.tsx",
    ],
  },
  {
    id: "benefits",
    area: "People and HR",
    title: "Benefits and life events",
    runtime: "Application + database",
    summary:
      "Coverage dates bound active enrollments. Employees submit life events and election-change requests for HR to inspect. An intent record alone cannot change coverage.",
    check:
      "Compare the last covered UTC day with the next day. Inspect the submitted election request in the HR queue.",
    code: [
      "lib/benefits/is-benefit-enrollment-active.ts",
      "lib/benefits/benefit-life-events.ts",
      "lib/benefits/create-benefit-election-change-request.ts",
    ],
    verification: [
      "tests/benefits-is-benefit-enrollment-active.test.ts",
      "tests/e2e/benefits-life-events-feature-019.spec.ts",
      "tests/e2e/benefits-election-change-feature-026.spec.ts",
    ],
    entries: [
      "src/app/api/v1/hr/benefits/election-change-requests/route.ts",
      "src/app/api/v1/hr/benefits/life-events/[id]/route.ts",
      "src/app/api/v1/hr/benefits/life-events/route.ts",
      "src/app/api/v1/me/benefits/election-change-requests/route.ts",
      "src/app/api/v1/me/benefits/life-events/route.ts",
      "src/app/api/v1/me/benefits/summary/route.ts",
      "src/app/employee/benefits/election-change/page.tsx",
      "src/app/employee/benefits/life-events/page.tsx",
      "src/app/employee/benefits/page.tsx",
      "src/app/hr/benefits/election-change-requests/page.tsx",
      "src/app/hr/benefits/life-events/page.tsx",
    ],
  },
  {
    id: "cases",
    area: "People and HR",
    title: "HR cases and operations",
    runtime: "Application + database",
    summary:
      "Employees open cases. HR reviews pending requests and corrections, while the dashboard summarizes operational activity.",
    check:
      "Trace an HR request through the pending queue and review action. Compare the dashboard with its own aggregate query.",
    code: [
      "lib/hr-case/create-hr-case-request.ts",
      "lib/hr-case/hr-case-requests-service.ts",
      "lib/hr/ops-analytics.ts",
    ],
    verification: [
      "tests/e2e/hr-case-feature-010.spec.ts",
      "tests/e2e/hr-dashboard-feature-021.spec.ts",
    ],
    entries: [
      "src/app/api/v1/hr/analytics/ops-summary/route.ts",
      "src/app/api/v1/hr/case-requests/pending/route.ts",
      "src/app/api/v1/hr/case-requests/review/route.ts",
      "src/app/api/v1/me/hr-case-requests/route.ts",
      "src/app/employee/hr-request/page.tsx",
      "src/app/hr/dashboard/page.tsx",
      "src/app/hr/review-queue/page.tsx",
    ],
  },
  {
    id: "leave",
    area: "Time and leave",
    title: "Leave requests and decisions",
    runtime: "Application + database",
    summary:
      "The portal reads a dated statement independently of request approval. A manager can finalize a pending request. The approval itself does not prove the balance posted.",
    check:
      "Compare the pending status rule with the PostgreSQL test that sends two decisions and reads back a single final record.",
    code: [
      "lib/pto/get-pto-summary.ts",
      "lib/time-off/time-off-requests-service.ts",
      "lib/leave/manager-team-time-off-service.ts",
      "formal/LeaveDecision.lean",
      "lib/leave/decision-source.generated.ts",
    ],
    verification: [
      "tests/integration/workflows/manager-leave-decision.integration.test.ts",
      "tests/unit/pto-summary-effective.test.ts",
    ],
    entries: [
      "src/app/api/v1/manager/team/time-off/decision/route.ts",
      "src/app/api/v1/manager/team/time-off/requests/route.ts",
      "src/app/api/v1/me/pto/summary/route.ts",
      "src/app/api/v1/me/time-off/requests/route.ts",
      "src/app/employee/pto/page.tsx",
      "src/app/manager/team-leave/page.tsx",
    ],
  },
  {
    id: "punch",
    area: "Time and leave",
    title: "Attendance and corrections",
    runtime: "Application + database",
    summary:
      "Clock actions and local calendar days feed personal and team attendance. Managers request corrections and HR reviews them before an approved change updates punches.",
    check:
      "Compare open and closed shifts. Check the applied punch on approval, including an overnight shift at the date boundary.",
    code: [
      "lib/attendance/punch-summary.ts",
      "lib/attendance/clock-in-self.ts",
      "lib/attendance/clock-out-self.ts",
      "lib/attendance/attendance-correction-requests-service.ts",
      "lib/attendance/apply-approved-correction-punch.ts",
    ],
    verification: [
      "tests/unit/attendance/apply-approved-correction-punch.test.ts",
      "tests/unit/attendance/open-shift.test.ts",
      "tests/zoned-calendar-day.test.ts",
      "tests/attendance-punch-summary.test.ts",
    ],
    entries: [
      "src/app/api/v1/attendance/clock-in/route.ts",
      "src/app/api/v1/attendance/clock-out/route.ts",
      "src/app/api/v1/hr/attendance/correction-requests/pending/route.ts",
      "src/app/api/v1/hr/attendance/correction-requests/review/route.ts",
      "src/app/api/v1/manager/team/attendance/correction-requests/route.ts",
      "src/app/api/v1/manager/team/attendance/today/route.ts",
      "src/app/api/v1/me/attendance/today/route.ts",
      "src/app/employee/time/page.tsx",
      "src/app/manager/punch-corrections/page.tsx",
      "src/app/manager/team-attendance/page.tsx",
    ],
  },
  {
    id: "calendar",
    area: "Time and leave",
    title: "Languages and scheduling",
    runtime: "Example + optional services",
    summary:
      "Localization covers names, formats and payroll split examples. Planning intersects work intervals across zones and factors holidays into sprint capacity.",
    check:
      "Compare overlapping schedules before and after a zone change. Inspect holiday sync separately. The locale test covers language selection only.",
    code: [
      "lib/i18n/locales.ts",
      "lib/l10n/working-hours.ts",
      "lib/l10n/display-name.ts",
      "lib/holidays/sprint-capacity.ts",
      "lib/holidays/nager-sync.ts",
      "scripts/sync-holidays.ts",
    ],
    verification: ["tests/unit/i18n/locales.test.ts"],
    entries: [
      "src/app/api/global-l10n/planning/sprint/[sprintId]/capacity/route.ts",
      "src/app/api/global-l10n/scheduling/overlap/route.ts",
      "src/app/global-l10n/payroll/splits/page.tsx",
      "src/app/global-l10n/planning/sprint/page.tsx",
      "src/app/global-l10n/profile/page.tsx",
      "src/app/global-l10n/scheduling/page.tsx",
    ],
  },
  {
    id: "hiring",
    area: "Talent",
    title: "Recruiting and offers",
    runtime: "Application + database",
    summary:
      "Requisitions carry pay ranges. Candidate applications move through stages, interviews and offers. Screening can create a separate human-reviewed proposal.",
    check:
      "Inspect a disallowed stage transition and a redacted applicant record. Review the interview flow before extending an offer.",
    code: [
      "lib/recruiting/requisitions.ts",
      "lib/recruiting/applications.ts",
      "lib/recruiting/job-interviews.ts",
      "lib/recruiting/screening.ts",
      "lib/recruiting/offers.ts",
    ],
    verification: [
      "tests/unit/recruiting/stage-transitions.test.ts",
      "tests/unit/recruiting/redact.test.ts",
      "tests/e2e/talent-depth-feature-020.spec.ts",
    ],
    entries: [
      "src/app/api/v1/recruiting/applications/[id]/interviews/route.ts",
      "src/app/api/v1/recruiting/applications/[id]/screening-proposals/route.ts",
      "src/app/api/v1/recruiting/applications/[id]/stage/route.ts",
      "src/app/api/v1/recruiting/applications/route.ts",
      "src/app/api/v1/recruiting/interviews/[id]/route.ts",
      "src/app/api/v1/recruiting/offers/[id]/extend/route.ts",
      "src/app/api/v1/recruiting/offers/route.ts",
      "src/app/api/v1/recruiting/requisitions/[id]/applications/route.ts",
      "src/app/api/v1/recruiting/requisitions/[id]/route.ts",
      "src/app/api/v1/recruiting/requisitions/route.ts",
      "src/app/manager/recruiting/page.tsx",
      "src/app/manager/recruiting/requisitions/[id]/page.tsx",
    ],
  },
  {
    id: "performance",
    area: "Talent",
    title: "Goals and review cycles",
    runtime: "Application + database",
    summary:
      "Employees and managers work with goals and individual reviews. A separate cycle controls the review period.",
    check:
      "Compare allowed and rejected cycle transitions and inspect how the two roles see a review.",
    code: [
      "lib/performance/cycles.ts",
      "lib/performance/goals.ts",
      "lib/performance/reviews-v2.ts",
    ],
    verification: [
      "tests/unit/performance/cycles.test.ts",
      "tests/e2e/performance-feature-015.spec.ts",
    ],
    entries: [
      "src/app/api/v1/manager/performance/goals/route.ts",
      "src/app/api/v1/manager/performance/reviews/[id]/route.ts",
      "src/app/api/v1/manager/performance/reviews/route.ts",
      "src/app/api/v1/me/performance/goals/route.ts",
      "src/app/api/v1/me/performance/reviews/[id]/route.ts",
      "src/app/api/v1/me/performance/reviews/route.ts",
      "src/app/api/v1/performance/cycles/[id]/route.ts",
      "src/app/api/v1/performance/cycles/route.ts",
      "src/app/employee/performance/goals/page.tsx",
      "src/app/employee/performance/reviews/page.tsx",
      "src/app/manager/team-performance/page.tsx",
    ],
  },
  {
    id: "learning",
    area: "Talent",
    title: "Courses and assignments",
    runtime: "Application + database",
    summary:
      "Course assignments create enrollments. Employees list assigned courses and record completion against their enrollment.",
    check:
      "Follow an assignment ID through the employee list and completion request. Verify the resulting status after reload.",
    code: ["lib/learning/courses.ts", "lib/learning/list-self-enrollments.ts"],
    verification: ["tests/e2e/learning-feature-017.spec.ts"],
    entries: [
      "src/app/api/v1/learning/courses/[id]/assignments/route.ts",
      "src/app/api/v1/learning/courses/route.ts",
      "src/app/api/v1/me/learning/enrollments/[id]/complete/route.ts",
      "src/app/api/v1/me/learning/enrollments/route.ts",
      "src/app/employee/learning/page.tsx",
    ],
  },
  {
    id: "statements",
    area: "Payroll",
    title: "Paystubs and tax documents",
    runtime: "Application + database",
    summary:
      "Paystub views map payment instructions to earnings, pre-tax deductions and withholding. Historical statements and tax document summaries have separate reads.",
    check:
      "Reconcile the net total from line items in minor units, then compare the history and current views. Inspect tax metadata separately.",
    code: [
      "lib/paystub/get-current-paystub.ts",
      "lib/paystub/get-paystub-history.ts",
      "lib/paystub/totals.ts",
      "lib/tax-documents/list-tax-documents.ts",
    ],
    verification: [
      "tests/paystub-totals.test.ts",
      "tests/e2e/pay-history-feature-007.spec.ts",
    ],
    entries: [
      "src/app/api/v1/me/paystub/current/route.ts",
      "src/app/api/v1/me/paystub/history/route.ts",
      "src/app/api/v1/me/tax-documents/summary/route.ts",
      "src/app/employee/paystub/history/page.tsx",
      "src/app/employee/paystub/page.tsx",
      "src/app/employee/tax-documents/page.tsx",
    ],
  },
  {
    id: "calculation",
    area: "Payroll",
    title: "Gross-to-net calculation",
    runtime: "Local package",
    summary:
      "The payroll workspace handles calendar segments, rounded minor units, commission tiers, progressive schedules, batch operations and deterministic input fingerprints. US and UK vectors illustrate selected cases.",
    check:
      "Run npm run test:payroll. Compare the same input twice and inspect the US bracket and UK PAYE and NI examples. These fixtures do not certify tax calculations.",
    code: [
      "packages/payroll-calc/src/compute.ts",
      "packages/payroll-calc/src/pipeline.ts",
      "packages/payroll-calc/src/segmentizer.ts",
      "packages/payroll-calc/src/policy.ts",
      "packages/payroll-calc/src/countries/uk/paye.ts",
    ],
    verification: [
      "packages/payroll-calc/src/payroll-calc.test.ts",
      "packages/payroll-calc/src/tables/us-fed-golden-vectors.test.ts",
      "packages/payroll-calc/src/countries/uk/uk-golden-vectors.test.ts",
    ],
    entries: [],
  },
  {
    id: "premiums",
    area: "Payroll",
    title: "Attendance premiums",
    runtime: "Application + database",
    summary:
      "Worked minutes feed premium-hour allocation and pay conversion. Payroll applies a separate jurisdiction and deduction policy.",
    check:
      "Follow a worked interval through the allocation test. Compare premium rounding with the payroll pipeline test before relying on a gross total.",
    code: [
      "lib/compliance/pay-premiums/allocate-premium-hours.ts",
      "lib/payroll/premium-earnings-from-attendance.ts",
      "lib/payroll/premium-pay-minor.ts",
      "lib/payroll/payroll-jurisdiction.ts",
      "lib/payroll/uk-statutory-deductions.ts",
    ],
    verification: [
      "tests/unit/compliance/pay-premiums-allocation.test.ts",
      "tests/unit/payroll/premium-pay-minor.test.ts",
      "packages/payroll-calc/src/pipeline-premium-gross.test.ts",
    ],
    entries: [],
  },
  {
    id: "close",
    area: "Payroll",
    title: "Run, retry and lock",
    runtime: "Application + database",
    summary:
      "Payroll builds period inputs, creates instructions and tracks exceptions. A targeted retry and an exception waiver have different effects. A locked period rejects later runs.",
    check:
      "Compare the period register before and after retry. Inspect the database test for a concurrent lock and the CSV export test for row formatting.",
    code: [
      "lib/payroll/run-payroll.ts",
      "lib/payroll/payroll-exceptions.ts",
      "lib/payroll/payroll-period-lifecycle.ts",
      "lib/payroll/export-period-detail-csv.ts",
      "formal/PayrollClose.lean",
      "lib/payroll/period-close.generated.ts",
    ],
    verification: [
      "tests/integration/workflows/payroll-close.integration.test.ts",
      "tests/unit/payroll/export-period-detail-csv.test.ts",
    ],
    entries: [
      "src/app/api/v1/payroll/runs/[periodId]/exceptions/route.ts",
      "src/app/api/v1/payroll/runs/[periodId]/lock/route.ts",
      "src/app/api/v1/payroll/runs/[periodId]/route.ts",
      "src/app/api/v1/payroll/runs/exceptions/[id]/route.ts",
      "src/app/api/v1/payroll/runs/route.ts",
      "src/app/hr/payroll-runs/[periodId]/page.tsx",
      "src/app/hr/payroll-runs/page.tsx",
    ],
  },
  {
    id: "filing",
    area: "Payroll",
    title: "Filing artifacts",
    runtime: "Application + database",
    summary:
      "US and UK builders produce synthetic filing payloads. Amounts must match the period currency. A stored digest helps identify the artifact.",
    check:
      "Inspect a missing or mixed currency before accepting totals. Verify the digest against the stored artifact. No filing is submitted here.",
    code: [
      "lib/payroll/payroll-filing-service.ts",
      "lib/payroll/filing-artifact-us.ts",
      "lib/payroll/filing-artifact-uk.ts",
      "lib/payroll/filing-artifact-hash.ts",
      "formal/FilingCurrency.lean",
      "lib/payroll/filing-currency.generated.ts",
    ],
    verification: [
      "tests/integration/workflows/filing-currency.integration.test.ts",
      "tests/unit/payroll/filing-currency.test.ts",
    ],
    entries: [
      "src/app/api/v1/payroll/runs/[periodId]/filing-artifact/route.ts",
    ],
  },
  {
    id: "binding",
    area: "Payroll",
    title: "Partner delivery",
    runtime: "Worker + external service",
    summary:
      "A reservation binds an export to the period, payload digest and stable export identity. The worker checks the artifact before dispatch.",
    check:
      "Compare the reserved digest with a changed one. Read the integration test for period mismatches. This check does not establish partner acceptance.",
    code: [
      "lib/payroll/partner-export-service.ts",
      "lib/payroll/partner-export-binding.ts",
      "lib/integrations/vendors/phase-c-handlers.ts",
      "formal/ExportBinding.lean",
      "lib/payroll/export-binding.generated.ts",
    ],
    verification: [
      "tests/integration/workflows/partner-export-binding.integration.test.ts",
      "tests/unit/integrations/stable-export-id.test.ts",
    ],
    entries: ["src/app/api/v1/payroll/runs/[periodId]/partner-export/route.ts"],
  },
  {
    id: "scim",
    area: "Integrations",
    title: "SCIM provisioning",
    runtime: "Application + database",
    summary:
      "SCIM endpoints serve schemas, resource types and user operations. Token scope, rate limits and tenant transactions constrain access.",
    check:
      "Compare the same user lookup under two synthetic tenants. Inspect the rate-limit and isolation tests before connecting an identity provider.",
    code: [
      "lib/scim/users-service.ts",
      "lib/scim/scim-request-guard.ts",
      "lib/scim/user-mapping.ts",
    ],
    verification: [
      "tests/integration/scim/scim-cross-tenant.integration.test.ts",
      "tests/unit/scim/rate-limit.test.ts",
    ],
    entries: [
      "src/app/api/scim/v2/ResourceTypes/route.ts",
      "src/app/api/scim/v2/Schemas/route.ts",
      "src/app/api/scim/v2/ServiceProviderConfig/route.ts",
      "src/app/api/scim/v2/Users/[id]/route.ts",
      "src/app/api/scim/v2/Users/route.ts",
    ],
  },
  {
    id: "jobs",
    area: "Integrations",
    title: "Integration jobs and retries",
    runtime: "Redis + workers",
    summary:
      "Integration instances store encrypted tokens. BullMQ workers process vendor jobs with refresh, retry, circuit breaking and a dead-letter queue.",
    check:
      "Trace a failed synthetic job to its sanitized queue record. Inspect replay and delivery URL validation before enabling an external endpoint.",
    code: [
      "lib/integrations/instances-service.ts",
      "scripts/integration-workers.ts",
      "lib/integrations/workers/integration-job-processor.ts",
      "lib/integrations/circuit-breaker.ts",
      "lib/integrations/workers/token-refresh.ts",
      "scripts/dlq-replay.ts",
      "lib/redis.ts",
      "lib/integrations/outbox/publish-outbox.ts",
    ],
    verification: [
      "tests/unit/integrations/dlq-sanitize.test.ts",
      "tests/unit/integrations/assert-safe-delivery-url.test.ts",
      "scripts/integration-e2e.sh",
    ],
    entries: ["src/app/api/v1/integrations/instances/route.ts"],
  },
  {
    id: "webhooks",
    area: "Integrations",
    title: "Signed webhook delivery",
    runtime: "Worker + external service",
    summary:
      "Subscriptions fan out to pending deliveries. The scheduler and delivery worker prepare signed requests using protected secrets.",
    check:
      "Compare signatures for the same payload and a changed payload in the test. Inspect fan-out and the secret backfill separately.",
    code: [
      "lib/webhooks/fan-out.ts",
      "lib/webhooks/signing.ts",
      "lib/webhooks/process-pending-deliveries.ts",
      "scripts/webhook-delivery-worker.ts",
      "scripts/backfill-webhook-secret-encryption.ts",
    ],
    verification: [
      "tests/unit/webhooks/fan-out.test.ts",
      "tests/unit/webhooks/signing.test.ts",
      "tests/unit/webhooks/secret-crypto.test.ts",
    ],
    entries: ["src/app/api/v1/integrations/webhooks/subscriptions/route.ts"],
  },
  {
    id: "events",
    area: "Integrations",
    title: "Domain events and connectors",
    runtime: "Optional infrastructure",
    summary:
      "A domain outbox supports local handling and a separate Kafka publisher. Reference adapters turn events into ledger entries and Slack-shaped messages.",
    check:
      "Inspect a balanced journal in the connector test. Check enqueue behavior separately. Neither test confirms delivery to a broker or partner.",
    code: [
      "lib/outbox/enqueue-event.ts",
      "lib/outbox/inproc-bus.ts",
      "workers/outbox-publisher/index.ts",
      "lib/connectors/sdk.ts",
      "lib/connectors/refs/general-ledger.ts",
      "lib/connectors/refs/slack-notify.ts",
    ],
    verification: [
      "tests/unit/outbox/enqueue-event.test.ts",
      "tests/unit/connectors/general-ledger.test.ts",
      "tests/unit/connectors/dispatch.test.ts",
    ],
    entries: [],
  },
  {
    id: "skills",
    area: "Analytics",
    title: "Skills and benchmarks",
    runtime: "Application + database",
    summary:
      "Skills matching builds a weighted target and compares embedding vectors. Benchmark reads and stored churn scores use separate datasets.",
    check:
      "Compare aligned and perpendicular vectors. Inspect the seeded data separately. A similarity score cannot establish job performance.",
    code: [
      "lib/analytics/skills-match.ts",
      "lib/analytics/churn.ts",
      "services/pipelines/fetch_benchmarks.py",
      "scripts/seed-predictive-demo.ts",
    ],
    verification: [
      "tests/unit/technical-coverage.test.ts",
      "tests/integration/demo/seed-phase3.integration.test.ts",
    ],
    entries: [
      "src/app/analytics/benchmarks/page.tsx",
      "src/app/analytics/churn/page.tsx",
      "src/app/analytics/skills/page.tsx",
      "src/app/api/v1/analytics/benchmarks/route.ts",
      "src/app/api/v1/analytics/churn/route.ts",
      "src/app/api/v1/analytics/skills/match/route.ts",
    ],
  },
  {
    id: "churn",
    area: "Analytics",
    title: "Churn training and scoring",
    runtime: "Optional Python services",
    summary:
      "Feature ETL and model training produce an artifact for a FastAPI scoring service. A role-checked application route forwards named features. Scoring without a loaded model returns 503.",
    check:
      "Inspect the training smoke job and compare feature order with the serving code. CI training alone does not validate the scoring service or model quality.",
    code: [
      "services/pipelines/etl_features.py",
      "services/pipelines/train_churn.py",
      "services/ml-serving/churn_api.py",
    ],
    verification: [".github/workflows/reusable-ci.yml"],
    entries: ["src/app/api/v1/ml/churn/score/route.ts"],
  },
  {
    id: "positions",
    area: "Gated previews",
    title: "Position planning",
    runtime: "Production off by default",
    summary:
      "The positions API models position records and allowed status transitions. The shared Track D guard blocks production access by default.",
    check:
      "Compare a valid and rejected transition in the unit cases. Test route availability separately with the guard test.",
    code: ["lib/positions/positions.ts", "lib/api/v1/track-d-guard.ts"],
    verification: [
      "tests/unit/positions/transitions.test.ts",
      "tests/unit/api/track-d-guard.test.ts",
    ],
    entries: ["src/app/api/v1/positions/route.ts"],
  },
  {
    id: "comp",
    area: "Gated previews",
    title: "Compensation planning",
    runtime: "Production off by default",
    summary:
      "Cycles separate draft, review, approval and application of recommendations. These guarded endpoints are separate from running payroll.",
    check:
      "Check whether a draft can jump to applied. Trace the approved recommendation path in source before attempting a local fixture.",
    code: [
      "lib/compensation/cycles.ts",
      "lib/compensation/recommendations.ts",
      "lib/api/v1/track-d-guard.ts",
    ],
    verification: [
      "tests/unit/compensation/cycles.test.ts",
      "tests/unit/api/track-d-guard.test.ts",
    ],
    entries: [
      "src/app/api/v1/compensation/cycles/[id]/route.ts",
      "src/app/api/v1/compensation/cycles/route.ts",
      "src/app/api/v1/compensation/recommendations/[id]/apply/route.ts",
      "src/app/api/v1/compensation/recommendations/route.ts",
    ],
  },
  {
    id: "workflow",
    area: "Gated previews",
    title: "Approval workflows",
    runtime: "Production off by default",
    summary:
      "Workflow definitions describe approval steps. Instances collect decisions through a separate route and engine.",
    check:
      "Inspect rejected step definitions before trying an instance. The schema test covers input shape, not an end-to-end approval.",
    code: ["lib/workflow/engine.ts", "lib/api/v1/track-d-guard.ts"],
    verification: [
      "tests/unit/workflow/steps-schema.test.ts",
      "tests/unit/api/track-d-guard.test.ts",
    ],
    entries: [
      "src/app/api/v1/workflow/definitions/route.ts",
      "src/app/api/v1/workflow/instances/[id]/decisions/route.ts",
      "src/app/api/v1/workflow/instances/route.ts",
    ],
  },
  {
    id: "survey",
    area: "Gated previews",
    title: "Engagement surveys",
    runtime: "Production off by default",
    summary:
      "Survey definitions and employee responses support an eNPS helper. It suppresses the score for groups smaller than five.",
    check:
      "Compare four responses with five in the test. A bucket threshold alone does not guarantee anonymity.",
    code: ["lib/engagement/surveys.ts", "lib/api/v1/track-d-guard.ts"],
    verification: [
      "tests/unit/engagement/enps.test.ts",
      "tests/unit/api/track-d-guard.test.ts",
    ],
    entries: [
      "src/app/api/v1/engagement/surveys/route.ts",
      "src/app/api/v1/me/engagement/responses/route.ts",
    ],
  },
  {
    id: "login",
    area: "Access and data",
    title: "Sign-in and sessions",
    runtime: "Application + identity provider",
    summary:
      "Session cookies, developer preview, OIDC and Neon login paths have distinct configuration. The session resolves the subject for employee self-service.",
    check:
      "Compare the demo preview and Neon completion tests. Check production mode guards before treating any preview as an authenticated session.",
    code: [
      "lib/auth/oidc-session.ts",
      "lib/auth/neon-auth-server.ts",
      "lib/auth/session-cookie.ts",
      "lib/auth/demo-preview.ts",
      "lib/security/request-auth.ts",
      "scripts/issue-dev-jwt.mjs",
      "scripts/ci-issue-e2e-jwts.mjs",
      "middleware.ts",
      "lib/auth/provision-session-from-oidc.ts",
    ],
    verification: [
      "tests/unit/auth/demo-preview.test.ts",
      "tests/unit/auth/neon-complete-route.test.ts",
      "tests/unit/security/assert-production-jwt-mode.test.ts",
    ],
    entries: [
      "src/app/api/auth/demo-preview/route.ts",
      "src/app/api/auth/demo-preview/status/route.ts",
      "src/app/api/auth/dev-bootstrap/route.ts",
      "src/app/api/auth/login/route.ts",
      "src/app/api/auth/neon/complete/route.ts",
      "src/app/api/auth/neon/login/route.ts",
      "src/app/api/auth/oidc/callback/route.ts",
      "src/app/api/auth/oidc/login/route.ts",
      "src/app/api/auth/session/route.ts",
      "src/app/api/neon-auth/[...path]/route.ts",
    ],
  },
  {
    id: "policy",
    area: "Access and data",
    title: "Request and tenant boundaries",
    runtime: "Application + database",
    summary:
      "The API layer checks role permissions, attributes and route policy. Tenant-scoped transactions support PostgreSQL row-level security. Request limits, field encryption and safe logging are separate controls.",
    check:
      "Compare the policy registry with actual route methods. The database test attempts a cross-tenant read. A registry check alone cannot test isolation.",
    code: [
      "lib/api/v1/define-v1-route.ts",
      "lib/security/policy-engine.ts",
      "lib/security/with-authorized-transaction.ts",
      "lib/security/with-tenant-transaction.ts",
      "lib/security/field-crypto.ts",
      "lib/security/safe-log.ts",
      "lib/prisma.ts",
      "lib/security/route-policies.ts",
    ],
    verification: [
      "scripts/check-route-policy-parity.mjs",
      "tests/integration/security/employee-rls-cross-tenant.integration.test.ts",
      "tests/unit/security/route-policies.test.ts",
      "tests/unit/core-hr/read-json-limited.test.ts",
    ],
    entries: [],
  },
  {
    id: "retention",
    area: "Access and data",
    title: "Retention and migrations",
    runtime: "Operator tools",
    summary:
      "Prisma owns application schema changes. Retention processing separates tenant discovery from tenant-scoped deletion of expired rows.",
    check:
      "Read the drain connection checks and migration validation before testing in a disposable database. No purge runs in this exercise.",
    code: [
      "prisma/schema.prisma",
      "scripts/db-push-guard.mjs",
      "scripts/retention-purge.ts",
      "lib/security/drain-db.ts",
    ],
    verification: [
      "tests/unit/security/drain-db.test.ts",
      "scripts/db-verify-migration.ts",
      "scripts/check-migration-timestamps.mjs",
    ],
    entries: [],
  },
  {
    id: "contracts",
    area: "Access and data",
    title: "HTTP and event contracts",
    runtime: "Schemas + extraction scaffolds",
    summary:
      "The Next.js application uses the monolith. OpenAPI describes selected HR and payroll routes. Protobuf contracts, outbox tables and a payroll period stub support separate service experiments.",
    check:
      "Run npm run contracts:drift. Compare the HTTP operations with route handlers and the optional SQL schemas. A schema does not start a service.",
    code: [
      "contracts/openapi/core-hr-v1.yaml",
      "contracts/openapi/payroll-v1.yaml",
      "proto/hr/core/v1/employee_commands.proto",
      "proto/hr/core/v1/employee_snapshot.proto",
      "proto/hr/payroll/v1/pay_run.proto",
      "services/core-hr/db/migrations/V001__domain_outbox.sql",
      "services/payroll/db/migrations/V002__payroll_period_stub.sql",
      "lib/payroll/ports/monolith-prisma.ts",
      "lib/backend/stack-manifest.ts",
    ],
    verification: [
      "scripts/check-openapi-drift.mjs",
      "scripts/check-lib-module-boundaries.mjs",
    ],
    entries: [],
  },
  {
    id: "examples",
    area: "Delivery",
    title: "Demo seeding and examples",
    runtime: "Local fixtures",
    summary:
      "The main application offers persona entry, example screens, mock routes and a capability hub. Bootstrap scripts populate a disposable database separately from the static travel exercise.",
    check:
      "Inspect the seed workflow and compare the capability hub with the static export. The frontend smoke test checks links, not provisioned accounts.",
    code: [
      "scripts/bootstrap-local-demo.ts",
      "scripts/seed-phase3-demo.ts",
      "scripts/db-load-employee-scenarios.ts",
      "lib/api/non-production-route.ts",
    ],
    verification: [
      "tests/unit/demo/seed-phase3-workflow.test.ts",
      "tests/e2e/competitive-tier1-smoke.spec.ts",
    ],
    entries: [
      "src/app/api/mock/demo-error/route.ts",
      "src/app/api/mock/jurisdiction-fields/route.ts",
      "src/app/demo/capabilities/page.tsx",
      "src/app/examples/jurisdiction/page.tsx",
      "src/app/examples/reporting/page.tsx",
      "src/app/page.tsx",
    ],
  },
  {
    id: "telemetry",
    area: "Delivery",
    title: "Health and operations",
    runtime: "Operator tools",
    summary:
      "Health, route timing, correlation IDs and OpenTelemetry cover different parts of the request path. Local scripts exercise reads and check service readiness.",
    check:
      "Compare the route timing tests with the health handler. Inspect the smoke script before running it against an authorized test environment.",
    code: [
      "instrumentation.ts",
      "lib/observability/node-sdk.ts",
      "lib/api/v1/route-timing.ts",
      "lib/security/correlation-id.ts",
      "scripts/load-test-ess-reads.mjs",
      "scripts/ops-staging-smoke.mjs",
      "scripts/production-safety-check.mjs",
      "scripts/security-scan.mjs",
    ],
    verification: ["tests/unit/api/route-timing.test.ts"],
    entries: ["src/app/api/health/route.ts"],
  },
  {
    id: "release",
    area: "Delivery",
    title: "CI, packaging and delivery",
    runtime: "Local checks + hosted CI",
    summary:
      "Separate jobs test the application, publish the static export and gate a tagged container release. Compose, Helm and Terraform describe distinct deployment options.",
    check:
      "Run npm run publish:check and inspect the tested commit comparison. The Pages workflow verifies its deployed source. A local build proves neither deployment nor infrastructure readiness.",
    code: [
      "scripts/harness/verify.sh",
      "scripts/release.mjs",
      "scripts/release-container.mjs",
      "scripts/release-gate.mjs",
      ".github/workflows/demo-pages.yml",
      "Dockerfile",
      "deploy/docker/compose.app.yml",
      "deploy/helm/hr-erp/Chart.yaml",
      "deploy/terraform/modules/hr-erp-app/main.tf",
      "vercel.json",
    ],
    verification: [
      "tests/release-gate.test.ts",
      ".github/workflows/reusable-ci.yml",
      "scripts/publish-check.sh",
    ],
    entries: [],
  },
  {
    id: "verification",
    area: "Delivery",
    title: "Browser and build checks",
    runtime: "Local tools",
    summary:
      "Static Pages tests, full-app navigation, seeded end-to-end runs and UI unit tests use separate configurations. The harness also checks dependency and module boundaries.",
    check:
      "Run npm run demo:test against the export. Compare the app-only tests and their fixtures before treating a passing static test as service evidence.",
    code: [
      "scripts/serve-static-demo.mjs",
      "scripts/capture-screenshots.mjs",
      "scripts/verify.sh",
      "scripts/patch-vendored-npm-brace.mjs",
      "tests/playwright.demo.config.ts",
      "tests/playwright.navigation.config.ts",
      "tests/vitest.config.ui.mts",
    ],
    verification: [
      "tests/demo/balance-replay.spec.ts",
      "scripts/check-ess-design-tokens.mjs",
      "scripts/check-stub-canary.sh",
      "scripts/reference-customer-exit-verify.mjs",
    ],
    entries: [],
  },
  {
    id: "isolation",
    area: "Delivery",
    title: "Isolation and negative tests",
    runtime: "Disposable environment",
    summary:
      "The tenancy proof and authorized local test suites exercise isolation and failure cases. They require a separate test environment and synthetic records.",
    check:
      "Inspect which database tests skip when no fixture exists. Compare the cross-tenant assertion with the helper that sets the tenant context.",
    code: [
      "scripts/adversarial.sh",
      "scripts/adversarial-probes.ts",
      "scripts/core-hr-adversarial-suite.ts",
      "scripts/tenancy-proof.mjs",
    ],
    verification: [
      "tests/integration/security/employee-rls-cross-tenant.integration.test.ts",
    ],
    entries: [],
  },
  {
    id: "hosting",
    area: "Delivery",
    title: "Rollout and rollback",
    runtime: "Operator tools",
    summary:
      "The Vercel build filter, staging checks and GitHub branch checks are separate from the Pages and container release paths.",
    check:
      "Compare the ignored-build test with the active Vercel configuration. Inspect rollback instructions for the intended release without changing a deployment.",
    code: [
      "scripts/vercel-ignored-build.mjs",
      "scripts/vercel-jwt-smoke.mjs",
      "scripts/print-production-rollback-steps.sh",
      "scripts/github-protection-audit.sh",
    ],
    verification: ["tests/unit/scripts/vercel-ignored-build.test.ts"],
    entries: [],
  },
];
