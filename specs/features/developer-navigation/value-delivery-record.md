# Developer navigation

Cycle 2026-12-hr-navigation · T3 · [Review plan](orchestrator-handoff.json)

## Scope and acceptance

Developers need to find the implementation behind the [leave exercise](../../../demo/README.md) and run the matching checks. HR reviewers keep their original controls. The public demo uses synthetic data and cannot authorize a release or update employee records.

1. Open Technical review at 390 and 1280 pixels. Select a build and follow its returned fields into the query, rule and tests. Return to the same trip. The [browser checks](../../../tests/demo/balance-replay.spec.ts) also change scope and test a missing statement.
2. Keep the root [Playwright](../../../playwright.config.ts) and [Vitest](../../../vitest.config.mts) defaults discoverable. Run both specialized browser configurations and the UI tests from the root using the [test guide](../../../tests/README.md).
3. Reduce root entries from 56 to 46. Keep current release and formatting settings equivalent. Group historical files under [the archive](../../../docs/_archived/README.md) and preserve the previous harness tree byte for byte. The publication check must still find the hook registration and security policy.

## Verification boundary

The local checks cover browser behavior, test discovery, the resolved settings and the paths used by CI. The T3 classification comes from link changes in the Cursor references. Review findings cover this diff only. The hosted workflow remains responsible for deployment and verification of the published commit. No migration or worker update applies. A reviewed revert restores the previous layout.
