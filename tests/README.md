# `tests/` — verification layout

| Layer | Path | Runner |
| --- | --- | --- |
| **Unit** | [`unit/`](unit/), `*.test.ts` at repo root of `tests/` | `npm run test` (Vitest) |
| **Integration** | [`integration/`](integration/) | `npm run test:integration` |
| **UI (client)** | [Vitest UI config](vitest.config.ui.mts) | `npm run test:ui` |
| **E2E** | [`e2e/`](e2e/) | `npm run test:e2e` (Playwright) |
| **Pages demo** | [Static preview config](playwright.demo.config.ts) | `npm run demo:build`, then `npm run demo:test` |
| **Navigation** | [Local app config](playwright.navigation.config.ts) | `npm run test:navigation` |

The root [Playwright](../playwright.config.ts) and [Vitest](../vitest.config.mts) configs support direct runner discovery. The npm scripts select the specialized configs above.

## Fixtures and helpers

| Path | Role |
| --- | --- |
| [`fixtures/employees/`](fixtures/employees/) | `EmployeeScenario` factories |
| [`helpers/`](helpers/) | Shared test utilities |
| `generated/` | Run `npm run qa:fixtures` to [generate batches locally](../scripts/qa-generate-fixture-batch.ts). Git ignores the output. |

## E2E auth

Set JWT env vars per suite — see [`.env.example`](../.env.example) (`HR_ERP_ESS_E2E_JWT`, etc.) and [docs/QA.md](../docs/QA.md).

**ESS friction budgets:** `tests/e2e/ess-friction-budgets.spec.ts` — [ess-friction-scorecard.md](../docs/product/ess-friction-scorecard.md).

**Output:** Playwright writes to `test-results/` (gitignored).
