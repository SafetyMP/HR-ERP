# Governance and contributor tools

[Documentation](../README.md) · [Project scope](../DESIGN-PIVOT.md) · [Repository rules](../../AGENTS.md)

## Review a change

1. Use the [change classifier](../../scripts/governance-manifest.mjs) with the [risk manifest](../../.cursor/governance/governance-manifest.yaml) to identify required review. The [team map](agent-team-map.md) describes each role.
2. Follow the [operator checklist](harness-operator-checklist.md) and the [site contract](factory-overlay.md). See the [project overlay](global-agent-governance-overlay.md) for how these controls fit together.
3. Check the [delivery requirements](devops-product-lifecycle-framework.md), [QA guide](../QA.md) and [review feedback process](governance-continuous-learning.md) before requesting release.

## Understand the tooling

- [Cursor runtime](cursor-3-native-runtime.md) and [product MCP governance](antigravity-product-mcp-governance.md) cover different execution environments.
- [Project positioning](evergreen-open-source-positioning.md) explains why the HR workflows serve as test cases.
- [Capability baseline](cursor-capability-baseline.md), [industry comparison](cursor-industry-alignment.md) and [hook rollout schedule](hook-rollout-schedule.md) record previous decisions. Check current configuration before relying on them.
