# HR ERP

**Repository scope.** This TypeScript project classifies changed files into risk tiers T0–T4 and maps changes to reviewers and tests. A multi-tenant Next.js application supplies leave, payroll and benefits workflows for testing oversight of AI-written changes. Use synthetic data only. The project provides no production HR, payroll or legal assurance.

**Business case.** An employee is about to book a flight. Should HR release a portal change after one balance check? The browser exercise simulates that decision. It cannot approve leave, deploy a release or establish cost savings.

[**Open the business demo · Would you release this HR update?**](https://safetymp.github.io/HR-ERP/) · [SafetyMP · Before Alex books the flight](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/hr.md)

## Architecture and entry points

The [application](src/app) uses [Prisma and PostgreSQL](prisma/schema.prisma). The [static demo](demo/app/leave-planner.tsx) runs independently in the browser. It reuses decision rules with synthetic rows and never calls the application API.

| Start here | Follow the implementation | Check the behavior |
| --- | --- | --- |
| [Change review CLI](scripts/review-change.ts) | The [classifier](scripts/governance-manifest.mjs) computes the tier. [reviewPaths](lib/qa/change-review.ts) recommends checks for recognized files. | [Reviewer mapping tests](tests/unit/change-review.test.ts) |
| [GET employee PTO summary](src/app/api/v1/me/pto/summary/route.ts) | [getPtoSummary](lib/pto/get-pto-summary.ts) selects the employee’s newest statement [effective at the read time](lib/pto/effective-statement.ts). | [Mocked Prisma query tests](tests/unit/pto-summary-effective.test.ts) |
| [PATCH manager decision](src/app/api/v1/manager/team/time-off/decision/route.ts) | The [decision service](lib/leave/manager-team-time-off-service.ts) updates a pending request using the [generated status rule](formal/LeaveDecision.lean). | [Competing writes in PostgreSQL](tests/integration/workflows/manager-leave-decision.integration.test.ts) |
| [Browser replay](demo/app/pto-replay.ts) | [checkPtoRead](lib/qa/pto-release-check.ts) checks hours and date and flags ambiguous records. | [Interactive trace tests](tests/demo/balance-replay.spec.ts) |

## Quick start

Use Node.js 22 and npm 10.9.2 through 10.x. Run the query tests and the static demo without a database.

```bash
git clone https://github.com/SafetyMP/HR-ERP.git
cd HR-ERP
npm ci
npx vitest run tests/unit/pto-summary-effective.test.ts tests/unit/pto-release-check.test.ts
npm run demo:build
npm run demo:preview
```

Open the printed preview URL. To test the export, stop the preview, run `npx playwright install chromium`, then `npm run demo:test`. Playwright starts a fresh preview. See the [demo guide](demo/README.md) for replay instructions.

For the full application, follow [local development](docs/community/local-development.md) to configure Docker, PostgreSQL, Redis and migrations. The competing-writes test skips without `DATABASE_URL`. Use a disposable test database and follow the [QA guide](docs/QA.md).

## Trace the release evidence

Run `npm run review:change` to list suggested checks for your diff. Inspect unmapped files manually. Run `npm run governance:lint` and `npm run governance:ci` to check risk tiers and handoffs. The release approver retains the decision.

[Lean verification](docs/architecture/verification.md) covers modeled rules such as the inclusive statement cutoff. It cannot establish which database row a running service selected. Use service evidence to confirm that result.

## What a team can learn

In the demo, open **Technical review** and request trace A just before noon. Retest at noon. The displayed hours and date stay the same while the selected statement becomes eligible. **Source code and tests** connects those fields to the service, the simulated builds and the regression test.

## Project resources

[Documentation](docs/README.md) · [Contributing](.github/CONTRIBUTING.md) · [Code of conduct](.github/CODE_OF_CONDUCT.md) · [Security](.github/SECURITY.md) · [Repository rules](AGENTS.md) · [Releases](https://github.com/SafetyMP/HR-ERP/releases)

Copyright 2026 HR ERP contributors. [Apache 2.0](LICENSE) · [Attribution](NOTICE)
