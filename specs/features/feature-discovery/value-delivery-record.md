# HR feature discovery

Cycle 2026-12-feature-discovery · [Review plan](orchestrator-handoff.json)

Developers need clear entry points for the full HR fixture and its governance tooling. A signed-in user needs to find a task without switching account or reading engineering notes.

1. **Review a change.** From the [planner](../../../demo/README.md), preserve the current trace through Technical review. Explore another service and compare two export digests. The [browser test](../../../tests/demo/feature-explorer.spec.ts) visits each feature and inspects links at both widths.
2. **Find the code.** Use the [directory](../../../README.md#feature-directory) to choose a module. The [inventory check](../../../tests/unit/technical-coverage.test.ts) covers every page and route file once and checks all listed files. A related check can cover only part of a feature.
3. **Open a task.** Filter the [home finder](../../../src/app/workspace-tasks.tsx) by workspace. The [navigation checks](../../../tests/e2e/navigation-redesign.spec.ts) exercise the search and open payroll runs without a persona change. They use synthetic sessions and unavailable service responses.
4. **Recognize unfinished work.** Keep previews, prototypes and service tools in [development](../../../src/app/home-dev-footer.tsx). The [UI checks](../../../tests/unit/components/workspace-tasks.test.tsx) cover all static workspace and development destinations and exclude the footer in production. Global operations can seed data on entry. Its links disable prefetch.

No permissions, payroll logic or integration settings change. Authorization and data correctness remain separate service responsibilities. A reviewed revert restores the previous navigation.
