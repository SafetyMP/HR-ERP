# HR ERP documentation

[Try the leave planner](https://safetymp.github.io/HR-ERP/) · [Project scope](DESIGN-PIVOT.md) · [Source overview](../README.md)

## Choose a task

| I need to… | Start here | Then |
| --- | --- | --- |
| Trace a change through the code | [Application and demo entry points](../README.md#architecture-and-entry-points) | [Service boundaries](architecture/lib-module-boundaries.md) · [Codebase map](architecture/codebase.md) |
| Run the full application | [Local development](community/local-development.md) | [Sign-in](community/local-development.md#6-sign-in-and-tokens) · [Docker](../deploy/docker/README.md) |
| Review a pull request | [Contributor guide](../.github/CONTRIBUTING.md) | [Risk tiers and rules](../AGENTS.md) · [Team responsibilities](meta/agent-team-map.md) |
| Verify a release | [QA prerequisites](QA.md) | [Automated tests](../tests/README.md) · [Lean models](architecture/verification.md) |
| Inspect governance rules | [Governance index](meta/README.md) | [Risk classifier](../scripts/governance-manifest.mjs) · [Review plan](../lib/qa/change-review.ts) |
| Evaluate a change with HR | [Demo and QA handoff](../demo/README.md) | [How dated statements work](product/pto-effective-statement-review.md) |
| Extend the teaching examples | [Product guide](product/README.md) | [Architecture](architecture/README.md) · [Task budgets](product/ess-friction-scorecard.md) |

## Reference

- **Application** — [Frontend](architecture/frontend.md), [server modules](../lib/README.md), [API contracts](../contracts/README.md) and [architecture decisions](../specs/alignment/README.md).
- **Data** — [Migrations](architecture/database-migrations-and-state.md), [tenant isolation](security/rls-session-contract.md), [access policy](security/policy-catalog.md), [storage](security/tls-and-data-at-rest.md) and [anonymization](security/anonymization.md).
- **Oversight** — [Compliance examples](compliance/README.md), [model oversight](ai-governance/README.md), [prediction logging](ml/README.md) and [site governance](meta/factory-overlay.md).
- **Operations** — [Application image and Pages demo](operations/package-and-pages.md), [environment](operations/vercel-managed-phase1-environment.md), [deployment](operations/phase1-production-checklist.md) and [rollback](operations/production-rollback-runbook.md).
- **Maintainers** — [Community guide](community/README.md), [branch protection](community/github-branch-protection.md), [private vulnerability reports](../.github/SECURITY.md) and [GitHub Releases](https://github.com/SafetyMP/HR-ERP/releases).

Earlier market targets, cost estimates, design notes and reviews are in the [historical archive](_archived/README.md). They describe the revisions and assumptions of their time.
