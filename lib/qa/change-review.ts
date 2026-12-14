import { checkPtoRead } from "./pto-release-check";

// An evidence plan supplements the file classifier. It never sets a risk tier.
const balance = "lib/pto/get-pto-summary.ts";
const manager = "lib/leave/manager-team-time-off-service.ts";
const runner = "lib/payroll/run-payroll.ts";
const kernel = "packages/payroll-calc/src/compute.ts";
export const changes = {
  statement: { label: "Balance lookup only", paths: [balance] },
  leave: { label: "Balance and manager approval", paths: [balance, manager] },
  pay: { label: "Balance and pay run", paths: [balance, runner] },
  combined: {
    label: "Balance, pay run and calculation",
    paths: [balance, runner, kernel],
  },
};
export const readings = {
  early: {
    label: "Future hours",
    current: 72,
    next: 88,
    day: "2026-12-14",
    shown: "next",
  },
  corrected: {
    label: "Corrected lookup",
    current: 72,
    next: 88,
    day: "2026-12-14",
    shown: "current",
  },
  hidden: {
    label: "Same hours, wrong date",
    current: 72,
    next: 72,
    day: "2026-12-14",
    shown: "next",
  },
  twin: {
    label: "Identical readings",
    current: 72,
    next: 72,
    day: "2026-12-10",
    shown: "current",
  },
  unsupported: {
    label: "Future hours without a current balance",
    current: null,
    next: 88,
    day: "2026-12-14",
    shown: "next",
  },
  absent: {
    label: "No current statement",
    current: null,
    next: 88,
    day: "2026-12-14",
    shown: "none",
  },
} as const;

const routes = [
  {
    paths: [
      "lib/qa/change-review.ts",
      "scripts/review-change.ts",
      "demo/app/change-review.tsx",
      "demo/app/leave-planner.tsx",
      "lib/qa/leave-plan.ts",
    ],
    owner: "QA lead",
    question:
      "Does the worksheet keep all required checks and reproduce the employee reading?",
    command: "npx vitest run tests/unit/change-review.test.ts",
    limit: "Also run the static demo suite for browser and export replay.",
  },
  {
    paths: [
      balance,
      "lib/pto/effective-statement.ts",
      "lib/qa/pto-release-check.ts",
    ],
    owner: "QA",
    question: "Did the portal select the statement effective at the read time?",
    command:
      "npx vitest run tests/unit/pto-summary-effective.test.ts tests/unit/pto-release-check.test.ts",
    limit:
      "The service tests use a simulated database. Ask for the selected timestamp if two records look identical.",
  },
  {
    paths: [manager],
    owner: "Leave administrator",
    question: "Can competing manager submissions leave two final decisions?",
    command:
      "npx vitest run tests/integration/workflows/manager-leave-decision.integration.test.ts",
    limit:
      "Use a disposable seeded PostgreSQL test database. Without DATABASE_URL this test skips.",
  },
  {
    paths: [runner],
    owner: "Payroll reviewer",
    question:
      "Did the pay run supply the intended amounts and period to the calculation?",
    command: "npx vitest run tests/unit/payroll/run-payroll-helpers.test.ts",
    limit: "Check calculation inputs separately from payment instructions.",
  },
  {
    paths: [kernel],
    owner: "Calculation maintainer",
    question: "Does the calculation package still pass its own examples?",
    command: "npm run test:payroll",
    limit:
      "Keep the separate review required by the repository’s governance rules.",
  },
];

export function reviewPaths(input: readonly string[]) {
  const paths = [...new Set(input)].sort();
  const checks = routes.flatMap(({ paths: known, ...route }) => {
    const matched = paths.filter((path) => known.includes(path));
    return matched.length ? [{ ...route, paths: matched }] : [];
  });
  const covered = new Set(checks.flatMap((check) => check.paths));
  return {
    paths,
    checks,
    unmapped: paths.filter((path) => !covered.has(path)),
    scope:
      "Suggested checks only. No tests have run and no release is approved.",
  };
}

export function reviewExample(
  change: keyof typeof changes,
  reading: keyof typeof readings,
) {
  const input = readings[reading];
  const cutoff = "2026-12-10T12:00:00.000Z";
  const rows = [
    ...(input.current === null
      ? []
      : [{ asOfDate: cutoff, hours: input.current }]),
    {
      asOfDate:
        input.day + (reading === "twin" ? "T15:00:00.000Z" : "T00:00:00.000Z"),
      hours: input.next,
    },
  ];
  const observed = {
    balanceHours: input.shown === "next" ? input.next : input.current,
    balanceAsOfDate:
      input.shown === "next"
        ? input.day
        : input.shown === "current"
          ? "2026-12-10"
          : null,
  };
  const finding = checkPtoRead(
    rows.map(({ asOfDate, hours }) => ({
      asOfDate: new Date(asOfDate),
      hours,
    })),
    new Date(cutoff),
    observed,
  );
  return {
    format: "synthetic-hr-review-v1",
    change,
    reading,
    cutoff,
    rows,
    finding,
    plan: reviewPaths(changes[change].paths),
  };
}
