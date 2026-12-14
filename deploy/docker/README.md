# Docker packaging (GitHub / GHCR)

The production **`Dockerfile`** lives at the repository root (see [ADR 0003](../../specs/alignment/decisions/0003-container-supply-chain.md): distroless Node, multi-arch).

## GitHub Container Registry

After [main validation](../../docs/operations/package-and-pages.md) succeeds on the exact commit, [Semantic Release](../../.github/workflows/semantic-release.yml) can create a tag and GitHub Release from Conventional Commits on `main` or `master`. When it creates a release, it calls [Publish container image](../../.github/workflows/publish-ghcr.yml) to publish the image to **`ghcr.io/<lowercase github.repository>`** and sign the digest.

To retry image publication for an existing stable GitHub Release, maintainers can select **Actions → Publish container image → Run workflow** on `main` or `master`. Supply all three inputs from that release.

- **tag** is the published tag, for example `v1.2.3`.
- **version** is the matching version without the prefix, for example `1.2.3`.
- **sha** is the full 40-character lowercase hexadecimal commit ID for that tag.

The [validator](../../scripts/release-container.mjs) rejects drafts, prereleases and mismatched commits. Only the latest release receives the `latest` image tag.

## Run locally with Compose

Run these commands from the repository root. Keep `docker-compose.yml` first so the app builds from the root Dockerfile. The app, PostgreSQL, Redis and optional architecture services publish their host ports on `127.0.0.1` for local testing with synthetic data. Use numeric `HR_ERP_APP_PORT` and `HR_ERP_PG_PUBLISH` overrides if ports 3000 or 15432 are busy.

Inside the app container, PostgreSQL and Redis use `postgres:5432` and `redis:6379`. If your shell or `.env` sets `DATABASE_URL` or `REDIS_URL` for a host application, use the container service addresses for this run. Keep development credentials local.

```bash
docker compose -f docker-compose.yml -f deploy/docker/compose.app.yml up -d --build app
```

Override the image to match a GHCR semver tag:

```bash
export HR_ERP_IMAGE="ghcr.io/safetymp/hr-erp:1.2.3"
docker compose -f docker-compose.yml -f deploy/docker/compose.app.yml pull app
docker compose -f docker-compose.yml -f deploy/docker/compose.app.yml up -d --no-build app
```

Set strong secrets for anything beyond local smoke tests.
