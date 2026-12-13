# HR ERP architecture

The default application runs as one Next.js service with a PostgreSQL database accessed through Prisma. Requests pass through identity and policy checks. Tenant-scoped transactions use PostgreSQL row-level security. Domain modules in `lib/` have explicit import boundaries.

Core HR owns employee records. Payroll and other domains must use explicit read APIs or events to integrate with Core HR. Changes to the database layout and event transport are tracked separately in the architecture decisions.

[Codebase map](codebase.md) · [Frontend conventions](frontend.md) · [Formal checks](verification.md) · [Project scope](../meta/evergreen-open-source-positioning.md) · [Documentation](../README.md)

See the [current runtime scope](../../specs/alignment/decisions/0001-phase1-scope.md), [proposed multi-database design](../../specs/alignment/decisions/0002-postgres-kafka-context-boundaries.md) and [payroll extraction plan](../../specs/alignment/decisions/0012-payroll-db-extraction.md).

## Where to start

| Artifact | Purpose |
| --- | --- |
| [Module proposal template](./module-proposal-template.md) | Required package before build: context, schema, APIs, events, lock ordering |
| [ADR template](../../specs/alignment/decisions/_TEMPLATE.md) | Decision record format (live ADRs numbered in same folder) |
| [Bounded contexts](./bounded-contexts.md) | Default service map and ownership |
| [lib/ module boundaries](./lib-module-boundaries.md) | Monolith import discipline + `npm run check:lib-boundaries` |
| [lib/README.md](../../lib/README.md) | Folder map for server modules |
| [Codebase map](codebase.md) | Repo-wide code navigation (`src/`, `scripts/`, `tests/`) |
| [SLO & load gates](./slo-and-load-gates.md) | Pooling, deadlock posture, observability checklist |
| [Database migrations & state custody](./database-migrations-and-state.md) | Multi-surface migrations, expand–contract, RLS, verification & fixtures |
| [Payroll run HTTP guide](./payroll-runs-api.md) | List, execute and inspect fixture payroll runs, with examples and known OpenAPI differences |
| [contracts/README.md](../../contracts/README.md) | Buf (gRPC), OpenAPI (REST), lint/version policy |

Related product flow: [Feature brief template](../product/feature-brief-template.md) → architecture module proposal → implementation.

## Contributor tools

**Agent skills:** Load **`@hr-domain-boundaries`** ([`.cursor/skills/hr-domain-boundaries/SKILL.md`](../../.cursor/skills/hr-domain-boundaries/SKILL.md)) for bounded contexts, Kafka/outbox, and contracts. For DDL, migrations, backfills, and verification hooks, load **`@hr-data-custody`** ([`.cursor/skills/hr-data-custody/SKILL.md`](../../.cursor/skills/hr-data-custody/SKILL.md)).
