# HR ERP documentation

[Project overview](../README.md) · [Browser walkthrough](https://safetymp.github.io/HR-ERP/) · [Local setup](../README.md#quick-start) · [Report a vulnerability](../SECURITY.md)

Use this project to study how teams review software changes. All employee and payroll examples must use synthetic data. The [project scope](DESIGN-PIVOT.md) explains why the HR application is a teaching environment.

## Start with a task

| Goal | First step | Further reading |
| --- | --- | --- |
| Review a leave discrepancy | [Demo cases](../demo/README.md) | [Which statement applies today?](product/pto-effective-statement-review.md) |
| Run the employee portal | [Local development](DEVELOPMENT.md) | [Sign-in and tokens](DEVELOPMENT.md#6-sign-in-and-tokens) · [Docker](../docker/README.md) |
| Understand the risk tier for a change | [Repository rules](../AGENTS.md) | [Review tools](meta/cursor-3-native-runtime.md) · [Team responsibilities](meta/agent-team-map.md) |
| Find the implementation | [Codebase map](architecture/codebase.md) | [Server modules](../lib/README.md) · [Web application](../src/README.md) · [Frontend conventions](architecture/frontend.md) |
| Reproduce a check | [QA guide](QA.md) | [Tests](../tests/README.md) · [Formal checks](architecture/verification.md) |
| Submit a change | [Contributing](../CONTRIBUTING.md) | [Community guide](community/README.md) · [Code of conduct](../CODE_OF_CONDUCT.md) |

## Architecture and data

- **System design** — [Overview](architecture/README.md), [domain ownership](architecture/bounded-contexts.md), [decision records](../specs/alignment/README.md) and [API contracts](../contracts/README.md).
- **Data access** — [Database migrations](architecture/database-migrations-and-state.md), [session isolation](security/rls-session-contract.md), [access policy](security/policy-catalog.md) and [transport and storage](security/tls-and-data-at-rest.md).
- **Example policy rules** — [Compliance guide](compliance/README.md) and [review requirements for the payroll and benefits examples](product/counsel-track-w3-w7.md).
- **Analytics** — [Model oversight](ai-governance/README.md), [prediction logging](ml/README.md) and [anonymization](anonymization.md).

## Example workflows and design history

Use the [workflow plan](product/stakeholder-value-plan.md) to choose a scenario. Check the [deferred features](product/deferred-platform-track.md) before including a lab or mock route in a walkthrough.

| Topic | Guides |
| --- | --- |
| Employee experience | [Task budgets and browser tests](product/ess-friction-scorecard.md) · [Pilot checklist](product/reference-customer-exit-pilot-checklist.md) · [Exit runbook](product/reference-customer-exit-runbook.md) |
| Feature design | [Product owner process](product/hr-product-owner-operating-model.md) · [Brief template](product/feature-brief-template.md) · [Feature briefs](product/feature-briefs/) |
| Prior assessments | [Completion baseline](product/codebase-completion-baseline.md) · [Audit index](product/completion-audits/README.md) · [Cost worksheet](product/competitive-ops-tco-worksheet.md) |
| Review process | [Collaboration template](../specs/templates/collaboration-plan.md) · [Factory workflow](factory-overlay.md) · [Project scope and FidusGate](meta/evergreen-open-source-positioning.md) |

The assessments describe the revisions they reviewed. Earlier plans and collaboration records are in the [archive](_archived/README.md). Use the [QA guide](QA.md) to check a new revision.

## Releases and maintenance

- [Package and Pages delivery](operations/package-and-pages.md) explains how the static demo and the [application image](../Dockerfile) are built. See the [container decision](../specs/alignment/decisions/0003-container-supply-chain.md) for signing and provenance.
- [Environment setup](operations/vercel-managed-phase1-environment.md) · [Deployment checklist](operations/phase1-production-checklist.md) · [Rollback](operations/production-rollback-runbook.md)
- [Branch protection](community/github-branch-protection.md) · [GitHub presentation](community/github-presentation.md) · [GitHub Releases](https://github.com/SafetyMP/HR-ERP/releases) · [Changelog](../CHANGELOG.md)
- [Apache 2.0](../LICENSE) · [Attribution](../NOTICE) · [Package metadata](../package.json)
