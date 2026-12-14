# HR ERP

**Review an AI-written change before employees rely on it.** HR ERP is a teaching project for HR leaders, quality teams and engineers. It combines a fictional employee portal with file-based risk tiers and reproducible tests.

[**Would you release this HR update?**](https://safetymp.github.io/HR-ERP/) Alex wants ten days off. The portal shows 88 hours. An 80-hour trip appears to fit, but only 72 hours are in effect today. Make HR’s recommendation. Then take the release approver’s seat. The balance is fixed, but the update also changes manager approvals. Try conflicting submissions from two tabs and decide what can ship. No login or database required.

[**SafetyMP · Before Alex books the flight**](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/hr.md) traces the move from building an employee portal to testing which checks should follow an AI-written change.

## What a team can learn

- **HR leaders** can see when a display error changes an employee’s plans. Change the trip from ten days to nine. The trip fits, yet the update still needs correction. Test whether extra checks justify a four-week pilot.
- **QA leads** can select **Equal hours, different dates** after the first decision to catch a balance that looks right but uses a future statement.
- **Engineering leads** can use **What else changed?** to assign checks by file. A correct leave balance tells them little about a payroll calculation in the same update.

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
