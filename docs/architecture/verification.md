# Lean policy checks

[Architecture](README.md) · [Test guide](../QA.md) · [CI workflow](../../.github/workflows/lean.yml)

Install Elan and run `npm run verify:lean` from the repository root. The command checks the six models below against the generated runtime files. The [toolchain file](../../lean-toolchain) pins the compiler.

## Risk classification

When changed paths trigger several minimum review tiers, the manifest classifier keeps the strongest one. Lean checks every combination of T0 through T4 and proves that merging tiers can only raise the minimum. Reordering or regrouping triggers gives the same result. The classifier and review gate read the generated tier order and dominance table. [Proof and generator](../../formal/RiskTiers.lean) · [Manifest aggregation](../../scripts/governance-manifest.mjs) · [Review gate](../../scripts/governance-lint.mjs)

These properties cover merging valid tier labels. The manifest’s choice of triggers, glob matching and human reviewer assignments need separate review.

After changing the tier model, regenerate its table with `lean --run formal/RiskTiers.lean --write` and review the diff.

## Leave decisions

The manager leave endpoint also takes its required source status from Lean. Only a pending request can accept a final decision. The database write includes that status, the tenant and the reporting relationship in its filter. If two submissions race, only the first committed update can determine the outcome. A PostgreSQL integration test submits competing decisions and checks the persisted winner. This check covers finality of the request; leave accruals and dated PTO balances have separate sources. [Model](../../formal/LeaveDecision.lean) · [Database writer](../../lib/leave/manager-team-time-off-service.ts)

## Payroll close

A payroll administrator can close a computed period once. The database update checks the tenant and Lean-generated source status before recording the closer and queuing the lock event in the same transaction. The pay-run writer uses the same model to reject locked and filed periods. A close waits for an admitted run to finish writing its payouts and event, including reruns that leave the period status unchanged. Lean checks these state transitions. The PostgreSQL integration test checks the stored reviewer and event count when closes compete. Payroll amounts, statutory rules and filing contents have separate tests. [Model](../../formal/PayrollClose.lean) · [Close writer](../../lib/payroll/payroll-filing-service.ts)

## Filing currency

The US and UK filing fixtures publish one net-pay total in minor units. Their writers check the currency and amount on every payout line, then check agreement across employees before saving the artifact. They reject mixed codes, unvalued percentage splits, crypto-asset lines and rows without an uppercase three-letter currency code. The code identifies the supplied unit. Currency-registry membership requires separate validation. A period with no instructions retains its empty total. Lean proves that admission requires every amount to be known in the same supplied currency. Exchange rates, tax calculation and agency acceptance are outside this check. [Filing model](../../formal/FilingCurrency.lean) · [Filing aggregation](../../lib/payroll/filing-currency.ts)

## Partner exports

The partner export worker checks the filing period in both the artifact row and its body, the recorded payload digest, and the export ID reserved for the tenant and integration before sending. A conflicting retry is rejected before it can enqueue or send a different artifact. The check compares stored identities. Rehashing historic JSONB bodies and external partner acceptance require separate evidence. [Export model](../../formal/ExportBinding.lean) · [Worker](../../lib/integrations/vendors/phase-c-handlers.ts)

## Paid time off

A statement applies when its effective time is at or before the read cutoff. Future statements must stay out of the displayed balance. [Model](../../formal/PtoStatement.lean) · [Reader](../../lib/pto/get-pto-summary.ts) · [Regression case](../product/pto-effective-statement-review.md)
