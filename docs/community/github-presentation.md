# GitHub presentation playbook

Audience: **maintainers**. This page captures the repository's GitHub "storefront" — the About panel, README trust signals, the demo image, and the community-health surface — plus how to keep them fresh. None of this changes the merge bar; it is presentation only.

## Repository About panel (GitHub UI)

Set in **Settings** or the gear icon next to About on the repo home. Keep it to a single sentence so it reads well in search results and the sidebar:

> HR scaffold for testing T0–T4 agent governance on a multi-tenant SaaS fixture — not a certified payroll vendor.

(About was shortened in September 2026 to lead with the governance scaffold, not mid-market HRIS. Keep it one sentence.)

- **Website:** leave unset unless a *project-owned* public demo exists. Do not point About at a personal Vercel team URL.
- **Topics:** confirm the set stays aligned with the niche — `hr`, `payroll`, `multi-tenant`, `saas`, `reference-architecture`, `agent-governance`, `cursor`, `nextjs`, `prisma`, `open-source`. Do not retitle the storefront as an ERPNext competitor.

## README and application screenshots

The [README](../../README.md) opens with a link to the static leave planner. The screenshots in [assets](../assets/) show the separate, self-hosted employee portal. Keep synthetic examples in both places. To refresh the application screenshots, use a disposable local environment.

1. `npm ci && cp .env.example .env`, then set `JWT_SECRET` in `.env`.
2. `npm run db:up && npm run demo:bootstrap && npm run dev`.
3. In another terminal: `npm run screenshots` (writes PNGs + `docs/assets/demo.gif`).

Optional: `SCREENSHOT_BASE_URL=https://your-preview.example npm run screenshots` for a hosted preview.

Re-capture when the employee shell (Feature 022) changes materially so the storefront does not drift from the product.

## Community profile

GitHub reports a community-health percentage under **Insights -> Community Standards**. The repo already reports 100 percent: README, LICENSE, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, issue templates, and a PR template are all present. Issue templates are YAML forms under [`.github/ISSUE_TEMPLATE/`](../../.github/ISSUE_TEMPLATE/). GitHub Discussions is intentionally not enabled; open-ended questions route through the documentation issue template (see [`.github/ISSUE_TEMPLATE/config.yml`](../../.github/ISSUE_TEMPLATE/config.yml)).

## Optional, later

- **Social preview image** — Settings -> Social preview. This is the Open Graph card shown when the repo is shared; it is separate from the README hero and can reuse a rendered version of the demo image.
- **OpenSSF Best Practices** — Maintainers with edit access can review the [existing HR-ERP assessment](https://www.bestpractices.dev/en/projects/13491/passing) against the [passing criteria](https://www.bestpractices.dev/en/criteria/0). Verify the result there before displaying any earned badge.

Related: [github-branch-protection.md](github-branch-protection.md) for required checks and rulesets.
