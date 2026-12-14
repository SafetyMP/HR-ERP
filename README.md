# HR ERP

**Repository scope.** This TypeScript project classifies changed files into risk tiers T0–T4 and maps changes to reviewers and tests. A multi-tenant Next.js application exercises oversight of AI-written changes across HR, time, payroll, talent and integration workflows. Use synthetic data only. The project provides no production HR, payroll or legal assurance.

[Architecture](#architecture-and-entry-points) · [Run and test](#quick-start) · [Sign in](#sign-in-locally) · [Follow a workflow](#follow-a-workflow) · [Find a feature](#feature-directory) · [Release checks](#trace-the-release-evidence) · [Documentation](docs/README.md)

> **Business case.** [Would you release this HR update?](https://safetymp.github.io/HR-ERP/) An employee is about to book a flight. Check the portal's balance and decide what evidence HR needs. The simulation cannot approve leave, deploy changes or establish savings.

## Architecture and entry points

The [Next.js application](src/app) serves employee, manager and HR workspaces. [Route handlers](src/app/api) call [domain services](lib) with request-specific access checks and [tenant-scoped transactions](lib/security/with-authorized-transaction.ts) on [PostgreSQL via Prisma](prisma/schema.prisma). The [payroll calculation package](packages/payroll-calc) is independently testable. Integration jobs use [BullMQ workers](scripts/integration-workers.ts) and Redis. Kafka, the Python analytics pipeline and partner delivery require separate configuration.

The [static demo](demo/app/leave-planner.tsx) runs in a separate browser build. It uses synthetic records, selected shared rules and a [source map](src/lib/navigation/feature-map.ts). It never calls the application API.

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

| Goal | Command | Prerequisites |
| --- | --- | --- |
| Check TypeScript and workspace components | `npm run typecheck` and `npm run test:ui` | Generated Prisma client from install |
| Check the feature map and isolated payroll math | `npx vitest run tests/unit/technical-coverage.test.ts` and `npm run test:payroll` | No database |
| Start the application | `npm run dev` | Complete the local setup and use a configured test identity |
| Exercise service workflows | `npm run test:integration` | [Test configuration](tests/README.md) and disposable infrastructure |
| Check six models and generated artifacts | `npm run verify:lean` | [Lean toolchain](lean-toolchain) |

### Sign in locally

Use the Next.js application for the following steps. The static preview has no sign-in or persistent records.

1. After `npm ci`, follow [local setup](docs/community/local-development.md#2-environment-variables). If you have no `.env`, copy [.env.example](.env.example) to `.env`. Set a unique local `JWT_SECRET` of at least 32 characters. Confirm `DATABASE_URL` points to a disposable local database. Keep the same `DEMO_TENANT_ID` during seeding and sign-in.
2. Run `npm run db:up`. Once PostgreSQL is healthy, run `npm run demo:bootstrap -- --skip-holiday`. The [bootstrap script](scripts/bootstrap-local-demo.ts) applies migrations and seeds synthetic data. This flag skips the external holiday import.
3. Run `npm run dev` and open [the application home](http://localhost:3000/). Under **Explore with a demo identity**, choose **Start as employee**. The [persona picker](src/components/demo/demo-persona-picker.tsx) starts a local session and redirects to `/employee`. Open **Time off** to inspect the employee’s balance.
4. Select **Workspaces** to return to [home](src/app/home-landing-client.tsx). In **Find a task**, choose **Employee** and search for “vacation”. The matching **Time off** link opens the same page. The [task filter](src/app/workspace-tasks.tsx) uses [workspace navigation](src/lib/navigation/role-nav.ts). Changing the filter keeps the current identity and permissions.

To try another role locally, return home, choose **Switch account**, then select a new [demo identity](lib/auth/demo-preview-config.ts).

| Local sign-in | First page | Task to try |
| --- | --- | --- |
| **Start as employee** | `/employee` | Search Employee for “vacation” and open **Time off**. |
| **Start as manager** | `/manager/team-attendance` | Search Manager for “offers” and open **Recruiting**. Select an existing requisition for details. |
| **Start as hr admin** | `/hr/dashboard` | Search HR operations for “close” and open **Payroll runs**. Inspect an existing period without starting a run. |

If the picker is missing, check the [local preview gate](lib/auth/demo-preview.ts). Setting `DISABLE_DEMO_PREVIEW_SIGNIN=1` disables it. With preview disabled and a configured provider, use **Sign in with your organization account**. The [sign-in guide](docs/community/local-development.md#6-sign-in-and-tokens) covers Neon Auth, OIDC and local API credentials. Keep local demo settings out of production.

### Navigate the application

For sign-in and role-specific examples, see [Sign in locally](#sign-in-locally). Under `npm run dev`, the [developer tools](src/app/home-dev-footer.tsx) connect example screens, analytics, localization and the QA fixture viewer. Opening a globalization page can seed or refresh data. Use a disposable database. Expand **Services, review tools and work in progress** for runtime requirements and source checks. Run `npm run test:navigation` for the [browser checks](tests/e2e/navigation-redesign.spec.ts) with synthetic session responses. The [UI test](tests/unit/components/workspace-tasks.test.tsx) verifies link coverage and the production footer boundary.

## Follow a workflow

Start with the [browser checks](#try-the-shared-rules) or use the [configured application](#sign-in-locally). The paths below distinguish decisions the browser can reproduce from state changes that require a local service. Keep test records synthetic.

### Try the shared rules

Open **Technical review** in the static preview. The leave trace, workspace finder, AI proposal and module explorer use independent inputs.

1. Choose **Request trace A** before noon. The two statements share a display date and hours. Compare their timestamps with the read cutoff. Keep this result open as a reference.
2. Choose **Find a workspace task**. In Manager, search for “offers” and select **Recruiting**. The [application search](src/lib/navigation/role-nav.ts) resolves the route. The finder shows the expected outcome, page, related implementation and check. Try “offers” under HR operations to see how the workspace limits the results. Use “close” there to inspect payroll.
3. From Recruiting, choose **Review a screening proposal**, or open **Try AI proposal review** directly. Try **Approve proposal** as Manager. The role lacks approval permission. Switch to HR administrator and retry. The actor now has permission but the proposal has skipped review.
4. Select **Send for review**, **Reject proposal**, then **Simulate execution**. The rejection remains final. Reset, submit as Manager, approve as HR administrator and try execution twice. Only the first execution passes. **Back to balance replay** restores the original trace. Retest at noon to see the cutoff change.

The [simulation](demo/app/proposal-review.ts) checks one role and one state transition per attempt. [Unit tests](tests/unit/proposal-review.test.ts) check five roles, five starting states and four actions. [Browser tests](tests/demo/product-workflows.spec.ts) reach every workspace destination. No account, model or database participates. For other examples, use **Explore all features** and try a locked period, mismatched currency, altered export digest or perpendicular skill vectors.

<details>
<summary><strong>Application workflows</strong> · leave, attendance, benefits, lifecycle and staff development</summary>

Use the same disposable tenant throughout. Return to home and change the demo identity between actions. The manager must supervise the employee in the fixture. Some actions require a higher authentication level or additional permissions. A blocked action is a reason to check the [route policy](lib/security/route-policies.ts) and test setup.

| Start | Follow through | Evidence to check |
| --- | --- | --- |
| Employee → Time off | Submit a request. In Manager → Team leave, decide a pending request. | The [decision handler](src/app/api/v1/manager/team/time-off/decision/route.ts) accepts an approval or denial. A conflicting decision should fail. Read the [balance](src/app/api/v1/me/pto/summary/route.ts) independently of the request status. |
| Employee → Time & attendance | Review the latest punch. Use Manager → Punch corrections, then HR operations → Requests & corrections. | Verify that only an approved correction changes the punch. The same [HR queue](src/app/hr/review-queue/hr-review-queue-client.tsx) reads employee cases separately. |
| Employee → Life events or Change benefits | Inspect HR’s Life events and Benefit change requests queues. | Compare the decision with **My benefits** and coverage dates. Recording an event alone does not enroll the employee. |
| HR operations → Onboarding templates | Compare a template with an assigned employee checklist. Open **Leaving** for separate exit tasks. | Inspect assigned task completion. A template alone gives no evidence of completion. |
| Employee → Goals, Performance reviews or Learning | Compare goals with Manager → Team performance. Complete a synthetic course assignment. | Review status belongs to a cycle. Course completion belongs to an enrollment. Check each independently. |

Use `npx vitest run tests/integration/workflows/manager-leave-decision.integration.test.ts` with the disposable PostgreSQL setup from [QA](docs/QA.md). Check that the competing-writes test actually ran. Without a configured database the test can skip.

</details>

<details>
<summary><strong>Recruiting and AI governance</strong> · trace a proposal through the API</summary>

Open **Manager → Recruiting** and inspect an existing requisition, its applications, interviews and offers. A proposal is a separate resource. For API testing use a disposable tenant and the authorized development identities from [local sign-in](docs/community/local-development.md#6-sign-in-and-tokens). The [governance API](lib/governance/request-auth.ts) reads a bearer token. A browser persona cookie alone does not authenticate these requests.

| Request | Expected result |
| --- | --- |
| `POST /api/v1/recruiting/applications/{id}/screening-proposals` with a synthetic `rationale` | The [screening service](lib/recruiting/screening.ts) masks common identifiers, saves a HIRE proposal and records its ID on the application. The stage stays unchanged. |
| Alternative [generic creation](src/app/api/governance/proposals/route.ts) via `POST /api/governance/proposals` | Supply feature key, subject type and reference, action type and [explanation](lib/governance/explanations.ts) with a summary and one to twenty factors. Expect a proposal ID and `PROPOSED`. |
| `PATCH /api/governance/proposals/{id}` with `{"action":"submit_for_review"}` | Expect `AWAITING_REVIEW`. A human reviewer can then send `approve` or `reject` with optional `reviewNotes`. Inspect the [updated status and audit event](lib/governance/proposals.ts). |
| `POST /api/governance/proposals/{id}/execute` with `{"actionKind":"HIRE"}` | In a separate disposable example, [execution](lib/governance/high-stakes.ts) checks the tenant, approval, matching action and prior use. A successful transaction records an action and sets `EXECUTED`. |
| [Stage update](src/app/api/v1/recruiting/applications/[id]/stage/route.ts) via `PATCH /api/v1/recruiting/applications/{id}/stage` | Moving from `OFFER` to `HIRED` requires `toStage` and the ID of an **APPROVED** HIRE proposal for this application. A proposal already marked `EXECUTED` cannot satisfy that [stage guard](lib/recruiting/applications.ts). |

The execution and stage checks above test separate paths. Use independent fixtures. Run `npx vitest run tests/unit/proposal-review.test.ts tests/unit/recruiting` for local role, redaction and stage checks. The [copilot transport test](tests/unit/copilot/mcp-server.test.ts) covers read-only MCP scaffolding separately.

</details>

<details>
<summary><strong>Payroll close</strong> · calculation, exceptions, filing and partner delivery</summary>

1. Run `npm run test:payroll` to check the local calculation package without creating instructions. Compare earnings and deductions with the employee’s **Pay statement**, **Pay history** and **Tax documents** in a seeded application.
2. Under **HR operations → Payroll runs**, choose a disposable period. Inspect instructions, exception counts and the period CSV in the [period client](src/app/hr/payroll-runs/[periodId]/hr-payroll-period-client.tsx). Resolve the source of an exception before retrying. A waiver records a decision without recomputing the amount.
3. With the appropriate test permissions, verify that unresolved blockers prevent a lock and a locked period prevents another run. The [close integration test](tests/integration/workflows/payroll-close.integration.test.ts) exercises the service. Locking affects subsequent actions, so keep a separate fixture for retries.
4. Inspect the US or UK payload, period currency and digest. The [currency test](tests/integration/workflows/filing-currency.integration.test.ts) and [export binding test](tests/integration/workflows/partner-export-binding.integration.test.ts) check different failures. A generated filing artifact or queued partner export provides no confirmation of agency receipt. Keep external delivery disabled in local reviews.

</details>

<details>
<summary><strong>Local services and previews</strong> · analytics, integrations, worker settings and limits</summary>

| Component | How to inspect it | Boundary |
| --- | --- | --- |
| Seeded analytics | Set `ANALYTICS_DEMO_MODE=1` locally for the seeded tenant. Inspect `/demo/capabilities`, `/analytics/benchmarks`, `/analytics/skills` and `/analytics/churn`. | The churn page reads stored scores. The [scoring route](src/app/api/v1/ml/churn/score/route.ts) calls a separate Python service. |
| Optional scoring | With Python 3.12 and the [serving dependencies](services/ml-serving/pyproject.toml) in a virtual environment, run `python services/pipelines/train_churn.py` on synthetic data. Start `python -m uvicorn churn_api:app --app-dir services/ml-serving --port 8090`. | Inspect `GET /health` for model state and feature order. The [service](services/ml-serving/churn_api.py) returns 503 on scoring without a loaded model. The application reads `ML_SERVING_URL`. Training is a smoke test, with no validation for employment decisions. |
| Provisioning and tenant scope | Inspect `/api/scim/v2/ServiceProviderConfig`, schemas, resource types and user operations with a scoped test client. Run the [cross-tenant test](tests/integration/scim/scim-cross-tenant.integration.test.ts) on an isolated database. | SCIM has its own [request guard](lib/scim/scim-request-guard.ts). Employee workspace permissions do not demonstrate provisioning access. |
| Worker queues | Inspect the [integration worker](scripts/integration-workers.ts) behind `npm run worker:integrations`. It uses Redis and PostgreSQL, publishes pending events, refreshes demo tokens and polls webhooks. | Terminal failures go to the dead-letter queue. `npm run worker:webhooks` polls deliveries separately. Both can send requests. Use isolated test receivers only. Verify signing offline via `npx vitest run tests/unit/webhooks`. |
| Kafka and retention | `npm run db:up:arch` adds the optional broker and separate databases. The [publisher](workers/outbox-publisher/README.md) behind `npm run outbox:kafka` reads `OUTBOX_DATABASE_URL` and `KAFKA_BROKERS`. | The publisher is a scaffold. The separate [retention worker](scripts/retention-purge.ts) permanently deletes expired rows. It is outside the preview workflow. |
| Restricted APIs | Inspect position, compensation, workflow and engagement modules through their tests. Run `npx vitest run tests/unit/api/track-d-guard.test.ts tests/unit/engagement/enps.test.ts`. | The [Track D guard](lib/api/v1/track-d-guard.ts) blocks production access by default. The score helper suppresses groups of fewer than five responses. |

</details>

<details>
<summary><strong>QA and operations</strong> · reproduce a fixture and check a change</summary>

- Run `npm run qa:fixtures -- --seed=12345 --count=10` to create `tests/generated/employees_seed_12345_n_10.json`. Repeat the seed to reproduce the batch. The [QA viewer](src/app/qa-lab/page.tsx) echoes a supplied `?scenarioId=` for correlation. It does not import this file or run assertions.
- Run `npm run contracts:drift`, `npm run check:route-policies` and `npm run check:lib-boundaries` to check documented HTTP shapes, route policy coverage and module boundaries. OpenAPI describes selected services. Extraction contracts and SQL experiments remain separate from the main Next.js runtime.
- Run `npm run ops:smoke` only against configured test infrastructure. Inspect environment, Redis, database and webhook secret checks. Provider acceptance, tenant isolation and the [release checks](#trace-the-release-evidence) require separate evidence.

</details>

## Feature directory

Expand an area to find the first implementation file and a related check. Each check covers a specific behavior. In **Technical review → Explore all features**, select a topic for the rest of its sources, page and API handlers, working examples and verification limits. The [coverage test](tests/unit/technical-coverage.test.ts) checks that every page and route appears exactly once.

<details>
<summary><strong>Review controls</strong> · change risk and ownership, handoffs and evidence, fixture lab and replay, AI proposals and human review, copilot tool contracts</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Classify a diff and assign known checks | [review-change.ts](scripts/review-change.ts) | [change-review.test.ts](tests/unit/change-review.test.ts) |
| Validate handoffs, evidence and PR scope | [governance-lint.mjs](scripts/governance-lint.mjs) | [governance-handoff-match.test.ts](tests/unit/governance/governance-handoff-match.test.ts) |
| Replay a leave case and trace simulated builds | [leave-planner.tsx](demo/app/leave-planner.tsx) | [leave-case-replay.test.ts](tests/unit/leave-case-replay.test.ts) |
| Review and execute typed AI proposals | [proposals.ts](lib/governance/proposals.ts) | [technical-coverage.test.ts](tests/unit/technical-coverage.test.ts) |
| Inspect read-only MCP descriptors and local transport | [mcp-tools.ts](lib/copilot/mcp-tools.ts) | [mcp-server.test.ts](tests/unit/copilot/mcp-server.test.ts) |

</details>

<details>
<summary><strong>People and HR</strong> · employee records and organization, self-service and profile, joining and leaving, benefits and life events, HR cases and operations</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Read employee, department and role records | [employees.ts](lib/core-hr/employees.ts) | [core-hr-postgres-suite.ts](scripts/core-hr-postgres-suite.ts) |
| Prefetch summaries and validate profile edits | [prefetch-me-reads.ts](src/lib/ess/prefetch-me-reads.ts) | [profile-patch-schema.test.ts](tests/profile-patch-schema.test.ts) |
| Assign onboarding tasks and record exits | [onboarding-templates-service.ts](lib/onboarding/onboarding-templates-service.ts) | [onboarding-feature-009.spec.ts](tests/e2e/onboarding-feature-009.spec.ts) |
| Review enrollment changes and life events | [is-benefit-enrollment-active.ts](lib/benefits/is-benefit-enrollment-active.ts) | [benefits-is-benefit-enrollment-active.test.ts](tests/benefits-is-benefit-enrollment-active.test.ts) |
| Open and route HR cases | [create-hr-case-request.ts](lib/hr-case/create-hr-case-request.ts) | [hr-case-feature-010.spec.ts](tests/e2e/hr-case-feature-010.spec.ts) |

</details>

<details>
<summary><strong>Time and leave</strong> · leave requests and decisions, attendance and corrections, languages and scheduling</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Select dated PTO and finalize a pending request | [get-pto-summary.ts](lib/pto/get-pto-summary.ts) | [manager-leave-decision.integration.test.ts](tests/integration/workflows/manager-leave-decision.integration.test.ts) |
| Process punches and approved corrections | [punch-summary.ts](lib/attendance/punch-summary.ts) | [apply-approved-correction-punch.test.ts](tests/unit/attendance/apply-approved-correction-punch.test.ts) |
| Format localized views and compare working hours | [locales.ts](lib/i18n/locales.ts) | [locales.test.ts](tests/unit/i18n/locales.test.ts) |

</details>

<details>
<summary><strong>Talent</strong> · recruiting and offers, goals and review cycles, courses and assignments</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Track applicants, stages and offers | [requisitions.ts](lib/recruiting/requisitions.ts) | [stage-transitions.test.ts](tests/unit/recruiting/stage-transitions.test.ts) |
| Configure review cycles, goals and feedback | [cycles.ts](lib/performance/cycles.ts) | [cycles.test.ts](tests/unit/performance/cycles.test.ts) |
| Assign courses and record completion | [courses.ts](lib/learning/courses.ts) | [learning-feature-017.spec.ts](tests/e2e/learning-feature-017.spec.ts) |

</details>

<details>
<summary><strong>Payroll</strong> · paystubs and tax documents, gross-to-net calculation, attendance premiums, run, retry and lock, filing artifacts, partner delivery</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Read pay statements, history and tax summaries | [get-current-paystub.ts](lib/paystub/get-current-paystub.ts) | [paystub-totals.test.ts](tests/paystub-totals.test.ts) |
| Compute tax, commission and rounded deductions | [compute.ts](packages/payroll-calc/src/compute.ts) | [payroll-calc.test.ts](packages/payroll-calc/src/payroll-calc.test.ts) |
| Allocate premium hours by jurisdiction | [allocate-premium-hours.ts](lib/compliance/pay-premiums/allocate-premium-hours.ts) | [pay-premiums-allocation.test.ts](tests/unit/compliance/pay-premiums-allocation.test.ts) |
| Run payroll, handle exceptions and lock a period | [run-payroll.ts](lib/payroll/run-payroll.ts) | [payroll-close.integration.test.ts](tests/integration/workflows/payroll-close.integration.test.ts) |
| Build currency-checked filing artifacts | [payroll-filing-service.ts](lib/payroll/payroll-filing-service.ts) | [filing-currency.integration.test.ts](tests/integration/workflows/filing-currency.integration.test.ts) |
| Bind partner exports to a reserved digest | [partner-export-service.ts](lib/payroll/partner-export-service.ts) | [partner-export-binding.integration.test.ts](tests/integration/workflows/partner-export-binding.integration.test.ts) |

</details>

<details>
<summary><strong>Integrations</strong> · scim provisioning, integration jobs and retries, signed webhook delivery, domain events and connectors</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Provision tenant-scoped users through SCIM | [users-service.ts](lib/scim/users-service.ts) | [scim-cross-tenant.integration.test.ts](tests/integration/scim/scim-cross-tenant.integration.test.ts) |
| Process vendor jobs, retries and failed deliveries | [instances-service.ts](lib/integrations/instances-service.ts) | [dlq-sanitize.test.ts](tests/unit/integrations/dlq-sanitize.test.ts) |
| Schedule signed webhook deliveries | [fan-out.ts](lib/webhooks/fan-out.ts) | [fan-out.test.ts](tests/unit/webhooks/fan-out.test.ts) |
| Publish outbox events and inspect example adapters | [enqueue-event.ts](lib/outbox/enqueue-event.ts) | [enqueue-event.test.ts](tests/unit/outbox/enqueue-event.test.ts) |

</details>

<details>
<summary><strong>Analytics</strong> · skills and benchmarks, churn training and scoring</summary>

Model scoring requires a loaded artifact. The CI link shows a training smoke test. It does not establish prediction quality.

| Task | Entry point | Related check |
| --- | --- | --- |
| Match skill vectors and inspect benchmarks | [skills-match.ts](lib/analytics/skills-match.ts) | [technical-coverage.test.ts](tests/unit/technical-coverage.test.ts) |
| Train and serve a churn model with Python | [etl_features.py](services/pipelines/etl_features.py) | [reusable-ci.yml](.github/workflows/reusable-ci.yml) |

</details>

<details>
<summary><strong>Gated previews</strong> · position planning, compensation planning, approval workflows, engagement surveys</summary>

Track D endpoints are disabled in production by default. These routes do not establish a complete end-user workflow.

| Task | Entry point | Related check |
| --- | --- | --- |
| Track position transitions | [positions.ts](lib/positions/positions.ts) | [transitions.test.ts](tests/unit/positions/transitions.test.ts) |
| Review compensation recommendations | [cycles.ts](lib/compensation/cycles.ts) | [cycles.test.ts](tests/unit/compensation/cycles.test.ts) |
| Run approval steps | [engine.ts](lib/workflow/engine.ts) | [steps-schema.test.ts](tests/unit/workflow/steps-schema.test.ts) |
| Collect survey responses and suppress small groups | [surveys.ts](lib/engagement/surveys.ts) | [enps.test.ts](tests/unit/engagement/enps.test.ts) |

</details>

<details>
<summary><strong>Access and data</strong> · sign-in and sessions, request and tenant boundaries, retention and migrations, http and event contracts</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Resolve sessions, OIDC and preview identities | [oidc-session.ts](lib/auth/oidc-session.ts) | [demo-preview.test.ts](tests/unit/auth/demo-preview.test.ts) |
| Apply request policy and tenant controls | [define-v1-route.ts](lib/api/v1/define-v1-route.ts) | [check-route-policy-parity.mjs](scripts/check-route-policy-parity.mjs) |
| Migrate data and enforce retention | [schema.prisma](prisma/schema.prisma) | [drain-db.test.ts](tests/unit/security/drain-db.test.ts) |
| Inspect OpenAPI and service extraction contracts | [core-hr-v1.yaml](contracts/openapi/core-hr-v1.yaml) | [check-openapi-drift.mjs](scripts/check-openapi-drift.mjs) |

</details>

<details>
<summary><strong>Delivery</strong> · demo seeding and examples, health and operations, ci, packaging and delivery, browser and build checks, isolation and negative tests, rollout and rollback</summary>

| Task | Entry point | Related check |
| --- | --- | --- |
| Seed examples and test personas | [bootstrap-local-demo.ts](scripts/bootstrap-local-demo.ts) | [seed-phase3-workflow.test.ts](tests/unit/demo/seed-phase3-workflow.test.ts) |
| Inspect readiness, timing and telemetry | [instrumentation.ts](instrumentation.ts) | [route-timing.test.ts](tests/unit/api/route-timing.test.ts) |
| Check CI, packaging and deployment gates | [verify.sh](scripts/harness/verify.sh) | [release-gate.test.ts](tests/release-gate.test.ts) |
| Verify static exports and browser workflows | [serve-static-demo.mjs](scripts/serve-static-demo.mjs) | [balance-replay.spec.ts](tests/demo/balance-replay.spec.ts) |
| Check tenant isolation in a disposable setup | [adversarial.sh](scripts/adversarial.sh) | [employee-rls-cross-tenant.integration.test.ts](tests/integration/security/employee-rls-cross-tenant.integration.test.ts) |
| Check rollout and environment-specific build rules | [vercel-ignored-build.mjs](scripts/vercel-ignored-build.mjs) | [vercel-ignored-build.test.ts](tests/unit/scripts/vercel-ignored-build.test.ts) |

</details>

## Trace the release evidence

Run the [change review CLI](scripts/review-change.ts) in a Git checkout after `npm ci`. It needs a local `origin/main` reference and shared commit history with `HEAD`. A downloaded source archive lacks that history. In a shallow clone, fetch enough history to resolve the merge base.

```bash
git fetch origin main:refs/remotes/origin/main
git merge-base origin/main HEAD
npm run review:change
```

The command compares the working tree to the merge base, including branch commits, staged and unstaged changes, and non-ignored untracked files. Read `plan.checks` for suggested owners and tests. Review `plan.unmapped` manually, even when the check list is empty. The `governance` field reports the manifest classification. The CLI runs no tests and grants no release approval.

Run `npm run governance:lint` and `npm run governance:ci` to check risk tiers and handoffs. The release approver retains the decision.

[Lean verification](docs/architecture/verification.md) covers modeled rules such as the inclusive statement cutoff. It cannot establish which database row a running service selected. Use service evidence to confirm that result.

## What a team can learn

In the demo, open **Technical review** and request trace A just before noon. Retest at noon. The displayed hours and date stay the same while the selected statement becomes eligible. **Source code and tests** connects those fields to the service, the simulated builds and the regression test.

[SafetyMP lesson · Before Alex books the flight](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/hr.md)

## Project resources

[Documentation](docs/README.md) · [Contributing](.github/CONTRIBUTING.md) · [Code of conduct](.github/CODE_OF_CONDUCT.md) · [Security](.github/SECURITY.md) · [Repository rules](AGENTS.md) · [Releases](https://github.com/SafetyMP/HR-ERP/releases)

Copyright 2026 HR ERP contributors. [Apache 2.0](LICENSE) · [Attribution](NOTICE)
