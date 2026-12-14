# HR ERP

**Review an AI-written change before employees rely on it.** HR ERP is a teaching project for HR leaders, quality teams and engineers. It combines a fictional employee portal with file-based risk tiers and reproducible tests.

[**Can Alex cover ten days off?**](https://safetymp.github.io/HR-ERP/) The portal shows 88 hours. An 80-hour trip appears to fit, but only 72 hours are in effect today. Decide whether to hold the update, compare a correction and give QA the same case to replay. No login or database required.

## What a team can learn

- **HR leaders** can see when a display error changes an employee’s plans. Change the trip from ten days to nine. The trip fits, yet the update still needs correction.
- **QA leads** can [compare two statements with equal hours](https://safetymp.github.io/HR-ERP/#balance-replay) and find out when they need the original query to identify the source.
- **Engineering leads** can [change the files under review](https://safetymp.github.io/HR-ERP/#change-review). A correct leave balance tells them little about a payroll calculation in the same update.

Use synthetic data only. The scenarios show a review method. They provide no production payroll, HR or legal assurance.

## Quick start

Use Node.js 22 and npm 10.9.2 through 10.x. To run the static demo locally, clone the repository and run the following commands.

```bash
git clone https://github.com/SafetyMP/HR-ERP.git
cd HR-ERP
npm ci
npm run demo:build
npm run demo:preview
```

Open the preview URL printed by the server. See the [demo guide](demo/README.md) for replay and browser tests. For the full employee application, follow [local development](docs/DEVELOPMENT.md) with Docker and a disposable database.

## Trace the release evidence

`npm run review:change` maps changes in your checkout to suggested tests and reviewers. Review unmapped files manually. `npm run governance:lint` and `npm run governance:ci` check the repository’s risk tiers and handoff rules. The release approver retains the decision.

[Leave plan](lib/qa/leave-plan.ts) · [Statement check](lib/qa/pto-release-check.ts) · [Review rules](scripts/governance-manifest.mjs) · [Lean verification](docs/architecture/verification.md)

## Project resources

[Documentation](docs/README.md) · [Contributing](.github/CONTRIBUTING.md) · [Code of conduct](.github/CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Repository rules](AGENTS.md) · [Releases](https://github.com/SafetyMP/HR-ERP/releases)

Copyright 2026 HR ERP contributors. [Apache 2.0](LICENSE) · [Attribution](NOTICE)
