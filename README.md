# HR ERP

**Can Alex trust the leave balance in the employee portal?** A coding agent has changed how the portal picks a paid time off statement. Alex wants to plan a day off. If the portal counts future hours too early, employees could make plans around time they cannot yet use.

[**Take the People Operations role**](https://safetymp.github.io/HR-ERP/) and compare what Alex sees at noon on December 10 with the dated statements. Decide whether to hold the update or pass this check, then download a note that quality assurance (QA) can use to reproduce your finding.

[![License](https://badgen.net/badge/license/Apache%202.0/blue)](./LICENSE)
[![Node.js](https://badgen.net/badge/node.js/22/339933)](https://nodejs.org/)
[![Quality gate](https://github.com/SafetyMP/HR-ERP/actions/workflows/quality-gate.yml/badge.svg?event=pull_request)](https://github.com/SafetyMP/HR-ERP/actions/workflows/quality-gate.yml)
[![Main validation](https://github.com/SafetyMP/HR-ERP/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/SafetyMP/HR-ERP/actions/workflows/deploy.yml)
[![Release](https://badgen.net/github/release/SafetyMP/HR-ERP)](https://github.com/SafetyMP/HR-ERP/releases/latest)
[![OpenSSF Scorecard](https://github.com/SafetyMP/HR-ERP/actions/workflows/scorecard.yml/badge.svg?branch=main)](https://scorecard.dev/viewer/?uri=github.com/SafetyMP/HR-ERP)

HR ERP is a teaching project for reviewing agent-written changes to a multi-tenant HR application. Its checks classify changed files by risk (T0–T4) and identify the evidence and reviewers needed before release. Leave requests, pay runs and benefits give reviewers realistic workflows to test.

**Use synthetic data only.** This scaffold is unsuitable for production HR records, payroll processing or legal advice.

[Quick start](#quick-start) · [Documentation](docs/README.md) · [Codebase map](docs/architecture/codebase.md) · [Releases](https://github.com/SafetyMP/HR-ERP/releases)

## Demo

The [statement review](https://safetymp.github.io/HR-ERP/#statement-review) runs without a database or sign-in. Compare two builds against the same records, then try a file with only a future statement. The release approver makes the final call.

[Compare three candidate builds at noon](https://safetymp.github.io/HR-ERP/#balance-replay). A change can display 72 hours while silently using a later statement. Move the clock by a millisecond to see when the date becomes valid. Try two records from the same day and decide when QA needs a query trace. [Replay the exported case](docs/product/pto-effective-statement-review.md#replay-a-synthetic-qa-case) using the same two fields that the portal receives.

**For QA leads and engineers.** [Plan checks for the changed files](https://safetymp.github.io/HR-ERP/#change-review). A corrected statement can satisfy People Operations while a manager approval or payroll change still needs evidence. Download the fictional QA worksheet, replay it locally, or run `npm run review:change` to [plan checks for your own branch](docs/product/pto-effective-statement-review.md#review-the-files-in-an-update).

Two separate exercises cover the manager’s response to Alex’s eight-hour request and a missing payment instruction at November’s payroll close. The [demo guide](demo/README.md) explains the examples and their tests.

## Quick start

To run the full application, install Node.js 22, npm 10.9.2 through 10.x and Docker with Compose. See [package.json](package.json) for the toolchain and [local development](docs/DEVELOPMENT.md) for optional services.

```bash
git clone https://github.com/SafetyMP/HR-ERP.git
cd HR-ERP
npm ci
cp .env.example .env
```

Set `JWT_SECRET` in `.env` to a unique random value of at least 32 characters. Keep `DATABASE_URL` pointed at the disposable local PostgreSQL database. If you change `HR_ERP_PG_PUBLISH` from port 15432, update the URL to match.

```bash
npm run db:up
docker compose ps
```

Wait for PostgreSQL and Redis to report healthy. Then apply migrations and load synthetic data. The flag skips the external holiday import.

```bash
npm run demo:bootstrap -- --skip-holiday
npm run tenancy
npm run dev
```

The [tenancy test](tests/integration/security/employee-rls-cross-tenant.integration.test.ts) checks whether a session for one tenant can read another tenant’s employee by ID. Once the server starts, open the [employee portal](http://localhost:3000/employee). See [sign-in and tokens](docs/DEVELOPMENT.md#6-sign-in-and-tokens) for API access. Stop the server with Ctrl+C and run `docker compose stop` to stop the local services.

### Screenshots

The self-hosted portal shows pay, time, leave and benefits for a synthetic employee.

<p align="center">
  <img src="docs/assets/demo.gif" alt="HR ERP employee portal — home, paystub, time and attendance, and benefits (synthetic demo data)" width="900" />
</p>

[Employee home](docs/assets/employee-home.png) · [Paystub](docs/assets/employee-paystub.png) · [Time and attendance](docs/assets/employee-time.png) · [Benefits](docs/assets/employee-benefits.png)

## Trace the release evidence

| Question | Inspect the example | Follow the application code |
| --- | --- | --- |
| Which leave balance did Alex see? | [Case inspector](demo/app/leave-inspector.tsx) | [Manager decision](lib/leave/manager-team-time-off-service.ts) · [Employee balance](lib/pto/get-pto-summary.ts) |
| What did Finance receive after a retry? | [Browser register](demo/app/payroll-close-model.ts) | [Payroll run](lib/payroll/run-payroll.ts) · [Period lifecycle](lib/payroll/payroll-period-lifecycle.ts) |
| Who reviews a change? | [Interactive review](https://safetymp.github.io/HR-ERP/#/technical?panel=governance) | [Governance manifest](scripts/governance-manifest.mjs) · [Handoff checks](scripts/governance-lint.mjs) |

## Lean verification

Run `npm run verify:lean` with Elan installed. The [verification guide](docs/architecture/verification.md) covers risk classification, leave, payroll, exports and dated balances. It distinguishes the model guarantees from the database tests and decisions left to human reviewers.

## Documentation

- [Project scope](docs/DESIGN-PIVOT.md) and [example workflows](docs/product/stakeholder-value-plan.md) explain which scenarios to demonstrate.
- [Architecture](docs/architecture/README.md), [frontend conventions](docs/architecture/frontend.md) and [row-level security](docs/security/rls-session-contract.md) describe how the application fits together.
- [Container setup](docker/README.md) and the [release guide](docs/operations/package-and-pages.md) explain the self-hosted image and the separate static Pages build.
- [Documentation index](docs/README.md) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)

## Contributing

Start with [contributing](CONTRIBUTING.md) and the [repository rules](AGENTS.md). Run `npm run governance:lint` to classify changes and `npm run governance:ci` to check the review requirements. The broader [verification script](scripts/harness/verify.sh) runs lint, build and tests. See [QA](docs/QA.md) for database and browser prerequisites.

[Code of conduct](CODE_OF_CONDUCT.md) · [Report vulnerabilities privately](SECURITY.md) · [Contributor resources](docs/community/README.md)

## License

Copyright 2026 HR ERP contributors. Licensed under [Apache 2.0](LICENSE). See [NOTICE](NOTICE) for attribution. Dependencies retain their own licenses.
