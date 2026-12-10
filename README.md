# HR ERP

Alex asks for eight hours off. The manager needs to plan coverage, and Alex needs to know how much leave is still available. A software change affects what the portal displays. People Operations must tell the release approver which revision it checked, what the manager had decided, and what balance the employee saw. [Open Alex’s leave case](https://safetymp.github.io/HR-ERP/)

HR ERP is a multi-tenant HR application used to test how teams govern agent-written software. Its repository checks classify changed files by risk (T0–T4) and identify the reviewers and evidence required. QA can replay a particular request state and give the approver a reproducible discrepancy or an observed result to sign off. Employee leave decisions and software release approval stay with the people responsible for each. [Trace the release evidence](#trace-the-release-evidence)

The HR systems owner can compare the existing checklist, a single automated balance test and a four-week pilot of the broader evidence process. Time comparable reviews and ask People Operations which balance errors slipped through each one. That lets the owner judge whether any additional review capacity covers the pilot cost. [Project scope](docs/DESIGN-PIVOT.md) · [Portfolio](https://github.com/SafetyMP/SafetyMP)

## Lean verification

When changed paths trigger several minimum review tiers, the manifest classifier keeps the strongest one. Lean checks every combination of T0 through T4 and proves that merging tiers can only raise the minimum. Reordering or regrouping triggers gives the same result. The classifier and review gate read the generated tier order and dominance table. [Proof and generator](formal/RiskTiers.lean) · [Manifest aggregation](scripts/governance-manifest.mjs) · [Review gate](scripts/governance-lint.mjs)

These properties cover merging valid tier labels. The manifest’s choice of triggers, glob matching and human reviewer assignments need separate review.

With Elan installed, run `npm run verify:lean` from the repository root. CI uses the version in `lean-toolchain` to check the proofs and compare the generated runtime table byte for byte. After a policy change, run `lean --run formal/RiskTiers.lean --write` and review the table diff.

The manager leave endpoint also takes its required source status from Lean. Only a pending request can accept a final decision. The database write includes that status, the tenant and the reporting relationship in its filter. If two submissions race, only the first committed update can determine the outcome. A PostgreSQL integration test submits competing decisions and checks the persisted winner. This check covers finality of the request; leave accruals and dated PTO balances have separate sources. [Model](formal/LeaveDecision.lean) · [Database writer](lib/leave/manager-team-time-off-service.ts)

## Demo

Try the same eight-hour request in two revisions before you recommend release. For a second handoff, revisit November’s payroll close and see what Finance receives after a targeted retry. Both cases use synthetic records. The separate application implements employee self-service, access controls and payroll calculations for testing and education. [Technical guide](https://safetymp.github.io/HR-ERP/#/technical?panel=request) · [Case sources and checks](demo/README.md)

A payroll administrator can close a computed period once. The database update checks the tenant and Lean-generated source status before recording the closer and queuing the lock event in the same transaction. The pay-run writer uses the same model to reject locked and filed periods. A close waits for an admitted run to finish writing its payouts and event, including reruns that leave the period status unchanged. Lean checks these state transitions. The PostgreSQL integration test checks the stored reviewer and event count when closes compete. Payroll amounts, statutory rules and filing contents have separate tests. [Model](formal/PayrollClose.lean) · [Close writer](lib/payroll/payroll-filing-service.ts)

The US and UK filing fixtures publish one net-pay total in minor units. Their writers check the currency and amount on every payout line, then check agreement across employees before saving the artifact. They reject mixed codes, unvalued percentage splits, crypto-asset lines and rows without an uppercase three-letter currency code. The code identifies the supplied unit. Currency-registry membership requires separate validation. A period with no instructions retains its empty total. Lean proves that admission requires every amount to be known in the same supplied currency. Exchange rates, tax calculation and agency acceptance are outside this check. [Filing model](formal/FilingCurrency.lean) · [Filing aggregation](lib/payroll/filing-currency.ts)

The partner export worker checks the filing period in both the artifact row and its body, the recorded payload digest, and the export ID reserved for the tenant and integration before sending. A conflicting retry is rejected before it can enqueue or send a different artifact. The check compares stored identities. Rehashing historic JSONB bodies and external partner acceptance require separate evidence. [Export model](formal/ExportBinding.lean) · [Worker](lib/integrations/vendors/phase-c-handlers.ts)

**Check what Alex sees today.** The PTO reader now excludes statements that are not effective yet. In the [release walkthrough](https://safetymp.github.io/HR-ERP/#statement-review), read a QA packet, make the call and download the evidence note. [Workflow and public comparison](docs/product/pto-effective-statement-review.md).

### Trace the release evidence

- **Reproduce Alex’s balance.** Choose a revision and request state in the case. The guide compares that selection with a recorded browser run. In the application, the manager’s service records the decision and the employee’s balance reader loads the latest dated balance under a tenant-scoped transaction. [Case inspector](demo/app/leave-inspector.tsx) · [Manager decision](lib/leave/manager-team-time-off-service.ts) · [Employee balance](lib/pto/get-pto-summary.ts)
- **Follow a payroll exception.** The November exercise lets you retry one missing instruction and compare the resulting register with the handoff to Finance. The exercise runs in browser memory. The separate application implements payroll runs and period locking. [Browser register model](demo/app/payroll-close-model.ts) · [Payroll run](lib/payroll/run-payroll.ts) · [Period lifecycle](lib/payroll/payroll-period-lifecycle.ts)
- **Decide who reviews a change.** The guide illustrates how changing a manager service, a migration or the payroll kernel calls for different reviewers. Repository checks classify the actual changed paths and apply the governance requirements before merge. HR and the release approver supply the judgment. [Interactive change review](https://safetymp.github.io/HR-ERP/#/technical?panel=governance) · [Governance manifest](scripts/governance-manifest.mjs) · [Change classification and handoff checks](scripts/governance-lint.mjs)

The screenshots below show the separate self-hosted employee application.

<p align="center">
  <img src="docs/assets/demo.gif" alt="HR ERP employee portal — home, paystub, time and attendance, and benefits (synthetic demo data)" width="900" />
</p>

### Screenshots

| Employee home                                   | Paystub                                      | Time & attendance                                   | Benefits                                       |
| ----------------------------------------------- | -------------------------------------------- | --------------------------------------------------- | ---------------------------------------------- |
| ![Employee home](docs/assets/employee-home.png) | ![Paystub](docs/assets/employee-paystub.png) | ![Time & attendance](docs/assets/employee-time.png) | ![Benefits](docs/assets/employee-benefits.png) |

The **employee portal** after `npm run demo:bootstrap`: one home for pay, time, PTO, and benefits. Run it locally in ~30 minutes ([Quick start](#quick-start)). Regenerate the hero GIF with `npm run screenshots` (requires a running dev server); see [`docs/community/github-presentation.md`](docs/community/github-presentation.md).

### Two evergreen layers in one repo

| Layer                        | What you learn / reuse                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Agent governance harness** | Risk tiers (T0–T4), Cursor hooks, handoffs, evidence CI — [`AGENTS.md`](AGENTS.md), [`docs/meta/cursor-3-native-runtime.md`](docs/meta/cursor-3-native-runtime.md) |
| **HR fixture domain**        | ESS, manager recruiting, payroll runs, benefits flows, SCIM/partner connectors — blast-radius surfaces, not an HRIS product pitch — [stakeholder value plan](docs/product/stakeholder-value-plan.md) |

Full positioning (fixture vs vendor, pairing with FidusGate): **[docs/DESIGN-PIVOT.md](docs/DESIGN-PIVOT.md)** · **[`docs/meta/evergreen-open-source-positioning.md`](docs/meta/evergreen-open-source-positioning.md)**.

**Under the hood:** **Next.js** (App Router) + **PostgreSQL** (Prisma), with defaults for **multi-tenant security**, **integrations** (Redis, optional Kafka), and **governance** docs (compliance, AI ethics, architecture ADRs). Human contributors and Cursor-orchestrated agents share the same merge bar.

[![License](https://badgen.net/badge/license/Apache%202.0/blue)](./LICENSE)
[![Node.js](https://badgen.net/badge/node.js/22+/339933)](https://nodejs.org/)
[![Quality gate](https://github.com/SafetyMP/HR-ERP/actions/workflows/quality-gate.yml/badge.svg?event=pull_request)](https://github.com/SafetyMP/HR-ERP/actions/workflows/quality-gate.yml)
[![Deploy production](https://github.com/SafetyMP/HR-ERP/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/SafetyMP/HR-ERP/actions/workflows/deploy.yml)
[![Release](https://badgen.net/github/release/SafetyMP/HR-ERP)](https://github.com/SafetyMP/HR-ERP/releases/latest)
[![OpenSSF Scorecard](https://github.com/SafetyMP/HR-ERP/actions/workflows/scorecard.yml/badge.svg?branch=main)](https://scorecard.dev/viewer/?uri=github.com/SafetyMP/HR-ERP)

**Jump to:** [Demo](#demo) · [Open source positioning](#open-source-evergreen-project) · [Prerequisites](#prerequisites) · [Quick start](#quick-start) · [Authentication](#authentication--api-access) · [Documentation](#documentation) · [Tech stack](#tech-stack) · [Security](#security-architecture) · [Containers](#releases--container-publishing) · [Contributing](#contributing) · [License](#license)

---

## Open source evergreen project

**Use this repo to:**

- Copy **agent harness** patterns: T0–T4 tiers, manifest overlay, `npm run governance:*`, Collaboration plane (Harness HITL)
- Run a **local fixture demo** and walk **W1–W5** paths (portal, payroll math, tenancy, hiring) so those hooks have blast radius — [stakeholder value plan](docs/product/stakeholder-value-plan.md)
- Study **regulated SaaS** patterns: RLS, contracts, payroll kernel, counsel-gated compliance docs
- **Fork and extend** the harness or the fixture — not to out-build ERPNext

**Do not use it as-is for:** production payroll compliance, legal HR advice, or “deploy tomorrow as your company HRIS.” It is **not** a certified payroll vendor.

Pair **[FidusGate](https://github.com/SafetyMP/FidusGate)** for Cedar gates and runtime receipts. Do **not** duplicate Cedar in this tree. See [evergreen positioning](docs/meta/evergreen-open-source-positioning.md#pairing-with-agent-security-oss-eg-fidusgate).

**Buyer / reference-customer demos:** stick to employee and HR paths in the value plan — not deferred mock, Track D, or lab routes ([`deferred-platform-track.md`](docs/product/deferred-platform-track.md)).

---

## Overview

| Area                          | Location                                                                                                                                                                                                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web app**                   | [`src/`](src/README.md) — **employee home** ([`/employee`](src/app/employee/)) with Feature **022** shell; manager/HR routes; dashboards (`/analytics`); **Phase 3 capability hub** (`/demo/capabilities` when `ANALYTICS_DEMO_MODE=1`); L10n lab; governance APIs; versioned REST under `/api/v1`. |
| **Server modules**            | [`lib/`](lib/README.md) — domain logic, security, integrations ([`CODEBASE.md`](CODEBASE.md))                                                                                                                                                                                                       |
| **Data plane**                | [`prisma/`](prisma/) — app DB and RLS-oriented migrations; optional **bounded-context** Postgres via Docker ([`docker-compose.yml`](docker-compose.yml)).                                                                                                                                           |
| **Security**                  | [`middleware.ts`](middleware.ts) for `/api/v1/*`; tenant session GUCs via [`lib/security/with-authorized-transaction.ts`](lib/security/with-authorized-transaction.ts).                                                                                                                             |
| **Contracts**                 | OpenAPI in [`contracts/openapi/`](contracts/openapi/) and Protobuf in [`proto/`](proto/) (see `npm run contracts:*`).                                                                                                                                                                               |
| **Workers**                   | Outbox → Kafka ([`workers/outbox-publisher/`](workers/outbox-publisher/)); BullMQ jobs (`npm run worker:integrations`).                                                                                                                                                                             |
| **ML / analytics (optional)** | Python under [`services/`](services/) — training, ETL, FastAPI serving (see [Predictive HR](#predictive-hr-churn-skills-benchmarks)).                                                                                                                                                               |

---

## Prerequisites

- **Node.js** **22+** (matches CI and the production container; older Node may work for local-only experiments).
- **npm** (comes with Node; the repo uses a committed lockfile — prefer `npm ci` for clean installs).
- **Docker** (optional, recommended) for Postgres, Redis, and optional Kafka/architecture profiles via Compose.

---

## Quick start

```bash
git clone https://github.com/SafetyMP/HR-ERP.git
cd HR-ERP
npm ci
cp .env.example .env
```

Edit **`JWT_SECRET`** in `.env`. The default app database is exposed on host port **15432** (see [`docker-compose.yml`](docker-compose.yml)); override with **`HR_ERP_PG_PUBLISH`** if that port is taken.

```bash
npm run db:up
npm run tenancy
```

`tenancy` reads `DATABASE_URL` from the environment or from `.env`. It proves a session bound to tenant B cannot `SELECT` tenant A's employee by primary key under row-level security. The login is not a superuser, because superusers bypass RLS.

The full portal is the longer path:

```bash
npm run demo:bootstrap
npm run dev
```

- **`demo:bootstrap`** applies Prisma migrations (unless you pass `--skip-migrate`), predictive HR seed, global L10n demo data, US/JP holiday import, and the **Phase 3** snapshot slice (performance, compensation, LMS, workflow, engagement, webhooks, COBRA).
- Set **`ANALYTICS_DEMO_MODE=1`** and **`DEMO_TENANT_ID`** (must match your seeded tenant) in `.env` to enable **read-only demo Postgres surfaces**: predictive dashboards under [`src/app/analytics`](src/app/analytics) and the **[capability hub](http://localhost:3000/demo/capabilities)** (`/demo/capabilities`).

Open [http://localhost:3000/employee](http://localhost:3000/employee) for the **employee portal** (pay, time, PTO, benefits, profile). The marketing home at `/` links manager/HR paths; with `ANALYTICS_DEMO_MODE=1`, use **Platform capabilities (Phase 3)** at `/demo/capabilities` and **Analytics & global labs** for churn/skills/benchmarks/L10n.

**Buyer demos:** Use W1–W5 ESS paths only — do not list Track D, `/mock`, or `/global-l10n` as shipped product ([`docs/product/deferred-platform-track.md`](docs/product/deferred-platform-track.md)).

**Deeper setup** (multiple databases, Kafka, workers, sign-in): [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

---

## Documentation

Full index: **[`docs/README.md`](docs/README.md)**.

### Getting started

| Resource                                     | Description                                               |
| -------------------------------------------- | --------------------------------------------------------- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)         | High-level architecture and map into `docs/architecture/` |
| [`CODEBASE.md`](CODEBASE.md)                 | Where code lives: `lib/`, `src/`, `scripts/`, `tests/`    |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local dev, auth, scripts, layout, troubleshooting         |
| [`docs/QA.md`](docs/QA.md)                   | Tests, fixtures, `FAILURE_SUMMARY` handoffs               |
| [`FRONTEND.md`](FRONTEND.md)                 | UI patterns, employee shell (022), a11y, API errors       |
| [`docker/README.md`](docker/README.md)       | OCI image and Compose overlay                             |

### Product and agents

| Resource                                                                                             | Description                                                                                  |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [`docs/DESIGN-PIVOT.md`](docs/DESIGN-PIVOT.md)                                                       | **September 2026** — compete on T0–T4 governance, not HR features                             |
| [`docs/meta/evergreen-open-source-positioning.md`](docs/meta/evergreen-open-source-positioning.md)   | **OSS scope** — fixture domain vs certified vendor; FidusGate pairing                        |
| [`docs/product/stakeholder-value-plan.md`](docs/product/stakeholder-value-plan.md)                   | Fixture walk paths (Track A/B/C, W1–W7)                                                      |
| [`docs/product/reference-customer-exit-runbook.md`](docs/product/reference-customer-exit-runbook.md) | Reference customer exit                                                                      |
| [`AGENTS.md`](AGENTS.md)                                                                             | Community contract, governance commands, verify (`./scripts/harness/verify.sh`)              |
| [`docs/factory-overlay.md`](docs/factory-overlay.md)                                                 | Corporate/site factory overlay                                                               |
| [`docs/meta/cursor-3-native-runtime.md`](docs/meta/cursor-3-native-runtime.md)                       | Operator loop (`governance:*`, `/multitask`)                                                 |

### Engineering and community

| Resource                                   | Description                                  |
| ------------------------------------------ | -------------------------------------------- |
| [`CONTRIBUTING.md`](CONTRIBUTING.md)       | Branches, PR bar, migrations, synthetic data |
| [`SECURITY.md`](SECURITY.md)             | Vulnerability disclosure                     |
| [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Community norms                              |
| [`CHANGELOG.md`](CHANGELOG.md)             | Release history (semantic-release)           |

---

## Authentication & API access

| Context                   | How                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Local API**             | `npm run jwt:dev` (or `jwt:dev:demo-employee`, `jwt:dev:demo-manager`, `jwt:dev:demo-hr`) — signs with `JWT_SECRET` in `.env`; see [`.env.example`](.env.example). |
| **Legacy Vercel API (deprecated)** | `npm run jwt:dev:vercel` uses deployment secrets; production mint requires `ALLOW_PRODUCTION_JWT_MINT=1` (Human authorization).                                    |
| **Browser sign-in**       | Neon Auth (Google) or OIDC when configured — [phase 1 production checklist](docs/operations/phase1-production-checklist.md).                                       |
| **Hosted demo**          | [GitHub Pages](https://safetymp.github.io/HR-ERP/) uses synthetic browser-local data and requires no JWT. |

`/api/v1/*` expects `Authorization: Bearer <JWT>` unless a route documents session/cookie auth.

---

## Tech stack

- **Runtime:** Node **22+**, **Next.js 16**, **React 19**, **TypeScript**
- **Data:** **Prisma 7**, PostgreSQL (**pgvector** image in Compose for the default DB)
- **UI:** **Tailwind CSS 4**, **Radix** primitives, **TanStack Query / Table**, **Recharts**
- **Validation:** **Zod**, **React Hook Form**
- **Tests:** **Vitest**, **Playwright**
- **Tooling:** **ESLint** (Next config), **Prettier**, **Buf**, **Spectral**

---

## npm scripts (shortlist)

### App and quality

| Command                                       | Use                                 |
| --------------------------------------------- | ----------------------------------- |
| `npm run dev` / `build` / `start`             | Dev server, production build, serve |
| `npm run lint`                                | ESLint                              |
| `npm run test` / `test:e2e`                   | Vitest / Playwright                 |
| `npm run security:scan`                       | Repository security scan            |
| `npm run contracts:openapi` / `contracts:buf` | Contract lint                       |

### Database and demo

| Command                                    | Use                                                        |
| ------------------------------------------ | ---------------------------------------------------------- |
| `npm run db:up` / `db:up:arch`             | Docker: default stack vs architecture profile              |
| `npm run db:migrate:deploy` / `db:migrate` | Deploy vs author migrations                                |
| `npm run demo:bootstrap`                   | One-shot local demo data                                   |
| `npm run screenshots`                      | README demo GIF + PNGs (2s per frame; dev server required) |
| `npm run db:studio`                        | Prisma Studio                                              |

### Auth, governance, and ops

| Command                                           | Use                                                                                 |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run jwt:dev` / `jwt:dev:demo-*`              | Dev JWT — [Authentication](#authentication--api-access)                             |
| `npm run governance:lint` / `governance:ci`       | Agent harness tier + merge gates                                                    |
| `npm run check:lib-boundaries`                    | Forbidden cross-import check                                                        |
| `npm run verify:reference-exit`                   | Reference-customer exit artifact check                                              |
| `npm run ops:smoke`                               | Staging smoke — [phase 1 checklist](docs/operations/phase1-production-checklist.md) |
| `npm run worker:integrations` / `worker:webhooks` | BullMQ workers                                                                      |

See [`package.json`](package.json) for the full list.

---

## Security architecture

- **Docs:** [`docs/security/stack-decision.md`](docs/security/stack-decision.md), [`docs/security/policy-catalog.md`](docs/security/policy-catalog.md), [`docs/security/rls-session-contract.md`](docs/security/rls-session-contract.md), [`docs/security/tls-and-data-at-rest.md`](docs/security/tls-and-data-at-rest.md)
- **CI:** [`npm run security:scan`](scripts/security-scan.mjs); ESLint rules around unsafe raw SQL ([`eslint.config.mjs`](eslint.config.mjs))
- **Dev JWT:** `npm run jwt:dev` (requires `JWT_SECRET` in `.env`)

---

## Predictive HR (churn, skills, benchmarks)

- **Schema:** [`prisma/schema.prisma`](prisma/schema.prisma) — e.g. `Department`, `JobRole`, `ChurnScore`, `MarketBenchmark`
- **Seed:** `npm run demo:bootstrap` or `npm run db:seed:predictive` — align `DEMO_TENANT_ID` with [`lib/l10n/demo-tenant.ts`](lib/l10n/demo-tenant.ts) (default `default-tenant`)
- **APIs:** [`src/app/api/v1`](src/app/api/v1) — `analytics/churn`, `analytics/skills/match`, `analytics/benchmarks`, `ml/churn/score`
- **Python:** [`services/pipelines/train_churn.py`](services/pipelines/train_churn.py); serve with `uvicorn churn_api:app --app-dir services/ml-serving --port 8090`; ETL [`services/pipelines/etl_features.py`](services/pipelines/etl_features.py)
- **Privacy:** [`docs/anonymization.md`](docs/anonymization.md)

---

## Releases & container publishing

- **Versioning:** Conventional Commits merged to `main` / `master` drive semantic-release after the main validation and demo workflow succeeds. Git tags and [GitHub Releases](https://github.com/SafetyMP/HR-ERP/releases) hold the release version and notes; releases do not rewrite tracked manifests or push commits to protected branches. `package.json` is private and this application is not published to npm.
- **Package:** GitHub Releases provide source archives. The root [Dockerfile](Dockerfile) packages the full application for self-hosting; [local Compose instructions](docker/README.md) cover runtime dependencies.
- **GHCR:** The release workflow explicitly calls [container publishing](.github/workflows/publish-ghcr.yml) for the released commit: `linux/amd64` and `linux/arm64`, SBOM, provenance, versioned image and `latest`, plus a Cosign signature. It does not rely on a release event created by `GITHUB_TOKEN` triggering another workflow.
- **Hosted demo:** [GitHub Pages](https://safetymp.github.io/HR-ERP/) receives only the tested static demo after all six main CI/QA jobs succeed. Hosted browser checks and `release.json` verify the deployed source commit. [Delivery and recovery details](docs/operations/package-and-pages.md).

**Verify a pulled image** (replace `OWNER`, `REPO`, `DIGEST`):

```bash
cosign verify "ghcr.io/OWNER/REPO@sha256:DIGEST" \
  --certificate-identity-regexp '^https://github.com/OWNER/REPO/\.github/workflows/publish-ghcr\.yml@.*' \
  --certificate-oidc-issuer-regexp '^https://token.actions.githubusercontent.com$'
```

**Local image smoke:**

```bash
docker build -t hr-erp:local .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL='postgresql://user:pass@host:5432/db?sslmode=require' \
  -e JWT_SECRET='replace-with-production-secret-at-least-32-chars' \
  hr-erp:local
```

---

## Contributing

Issues and PRs are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), [`SECURITY.md`](SECURITY.md), and [`docs/community/README.md`](docs/community/README.md). Docs-only edits can use the [lightweight PR path](CONTRIBUTING.md#lightweight-prs-docs-only). Branch protection and CI expectations: [`docs/community/github-branch-protection.md`](docs/community/github-branch-protection.md); GitHub presentation upkeep: [`docs/community/github-presentation.md`](docs/community/github-presentation.md).

By contributing, you agree your contributions are licensed under the **Apache License 2.0**, the same license as the project (see [`LICENSE`](LICENSE)), unless you state otherwise.

---

## Third-party software

This application depends on many open-source packages. **Each dependency has its own license.** For an aggregate view, use your toolchain (for example `npm ls` and package metadata, or your organization’s SBOM process). **Product and company names** (e.g. Next.js, PostgreSQL, Redis) may be trademarks of their respective owners; this README does not imply affiliation.

---

## License

Copyright 2026 HR ERP contributors.

Licensed under the **Apache License, Version 2.0**. See the full legal text in **[`LICENSE`](LICENSE)** and attribution notes in **[`NOTICE`](NOTICE)**.

`SPDX-License-Identifier: Apache-2.0`
