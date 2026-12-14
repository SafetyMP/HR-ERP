# Technical workflow acceptance

Cycle 2026-12-technical-workflows · [Review plan](orchestrator-handoff.json)

A developer should be able to reproduce an HR control boundary before setting up a tenant. The [walkthrough](../../../README.md#follow-a-workflow) separates the browser exercise from application records and operator services.

1. Search all three workspaces and select any task. Its guide must resolve to the actual page and a related module check. Verify a query with no results clears the previous match.
2. Pass from Recruiting into a synthetic hiring proposal. An unauthorized attempt must preserve the state. A permitted actor still needs an allowed transition. Check all role, status and action combinations against the expected [permission and transition matrix](../../../tests/unit/proposal-review.test.ts).
3. Exercise rejection, retry, reset and a successful path. Return to the selected trace without downloading files, sending service requests or changing the underlying trip. The [browser suite](../../../tests/demo/product-workflows.spec.ts) repeats these checks at 390 and 1280 pixels. At 320 pixels, check [selected text, focus and disabled controls](../../../tests/demo/contrast.spec.ts) in the demo and [explicit workspace theme changes](../../../tests/e2e/navigation-redesign.spec.ts) under both light and dark system preferences.

The simulation runs selected rules on synthetic inputs. Authorization, persistence, proposal ownership and employment actions remain server responsibilities. The release approver retains the publication decision. A reviewed revert removes the technical controls without a data migration.
