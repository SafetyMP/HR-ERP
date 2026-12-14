# Would you release this HR update?

[Open the planner](https://safetymp.github.io/HR-ERP/). As the HR reviewer, decide whether employees can rely on a portal change. Compare ten eight-hour days with nine. Only the most recent statement in effect at noon on December 10 counts. This synthetic exercise estimates leave available today. It makes no prediction about future accrual, approval or employee outcomes.

1. Choose **Check the statement**. Ten days would leave eight hours according to the portal, but the effective balance is eight hours short.
2. Recommend a hold or a pass. Compare **Corrected lookup** and **Equal hours, different dates**. Even when nine days fit, the wrong date is a reason to investigate.
3. Choose **Review the corrected update**. The display now agrees with the dated statement. Take the role of the release approver. Compare **Release this update** with **Hold for evidence**, then try **Approval first** and **Denial first** for the same manager on two tabs. Each attempt starts with a fresh pending test request. One outcome means arranging cover, the other keeps the test employee on the schedule.
4. Under **What else changed?**, split out the manager change with **Balance lookup only**. Compare the cost of waiting for an unrelated test with the risk of releasing an update that touches pay. Changing trip length or scope clears prior release evidence.
5. Change the files in the update. Open each reviewer’s assignment to see their check and its limits. Choose **Ask QA to trace the balance**. The trip, balance finding and reviewer list stay with you through the investigation.

The two-tab simulation uses the [generated status rule](../lib/leave/decision-source.generated.ts). It shows ordered transitions in memory. Only a separate [database test](../tests/integration/workflows/manager-leave-decision.integration.test.ts) exercises competing writes and checks the stored decision.

## Evaluate the review process

For four weeks, compare the current release checklist, a dated balance check and additional checks based on the files that changed. Review the same changes under each approach. Measure review time, missed errors and needless holds. Keep release authority with the usual approver. Try **15 minutes recovered** and then **30 minutes recovered**. At 24 changes, $75 per hour and a $600 pilot, the estimated value of reviewer time less pilot cost changes from −$150 to +$300. Adjust the assumptions, choose a review approach and check its limits. These numbers are illustrative. A break-even estimate cannot approve a release.

## Replay the planner

Choose **Technical review** at any time. QA runs a separate synthetic test, leaving Alex’s plan unchanged.

1. With two identical readings, start one millisecond before noon. The employee sees 72 hours and the same date regardless of which statement supplied them.
2. Choose **Request trace A**. The simulated selection points to noon, too early for that statement. Try **Request trace B** to see the 09:00 selection.
3. Retest at noon. The noon statement now counts. Switch to **First statement shows zero** and compare absence a moment before noon with a genuine zero at noon.
4. Choose **Return to Alex’s trip**. Keep the same review scope and recommendation. A real release would need a service trace and evidence from the other assigned reviewers.

## Earlier exercises

The [exercise library](https://safetymp.github.io/HR-ERP/#exercises) preserves earlier QA and payroll examples for existing bookmarks. Select **Back to leave planner** to open a fresh trip. The exercises use temporary browser state.

[Check future-only statements](https://safetymp.github.io/HR-ERP/#statement-review) and route the reading to QA in the same page.

[Compare three builds](https://safetymp.github.io/HR-ERP/#balance-replay) on the same statement history. Switch between dates, two identical readings on one day and a first zero balance. Shift the read time across noon, then inspect the selected record for each candidate. The [replay guide](../docs/product/pto-effective-statement-review.md#replay-a-synthetic-qa-case) explains what QA can infer from hours and a date.

A separate exercise follows Alex’s eight-hour request for December 14. Open the leave file, compare revisions A and B, then record a hold or sign-off against the request states you inspected. A separate November payroll exercise includes the register, dated source records, targeted retry and Finance handoff. All exercises use fictional records.

## Framework and technical guide

The repository classifies code changes on a T0–T4 risk scale and routes review according to the affected paths. In the case, HR supplies a testable rule, QA checks the same revision and decision, and the HR systems owner gives the release approver the evidence. The four-week pilot uses illustrative capacity assumptions. The employee's manager separately approves or declines the request.

The guide opens one component at a time. Follow the selected request to its dated balance, compare one of six recorded browser runs, inspect the current session's payroll register, or explore the review plan for a real file path. Bookmarks preserve the selected leave revision, state, comparison run and guide panel. Payroll actions and recommendations are local to the current visit. The release fixture does not write to application records.

[UW–Madison manager guidance](https://hr.wisc.edu/hr-guides/for-managers-and-supervisors/managing-employees-time-off-requests/) · [University of Florida payroll review](https://cfo.ufl.edu/procedures-training-resources/payroll/timekeeping-review-and-approval/) · [Original payroll exercise](https://github.com/SafetyMP/HR-ERP/tree/24b8bc9/demo/app) · [Repository design and scope](../docs/DESIGN-PIVOT.md).

## Run and verify

From the repository root use Node 22 and the project npm version. Run `npm ci`, `npm run demo:build`, then `npm run demo:preview`. The static export lives in `demo/out` and uses the GitHub Pages path `/HR-ERP/` by default. Run `npm run demo:test` against the build with the pinned Playwright Chromium installed.

## Inspect the rest of HR ERP

Open **Technical review → Explore all features**. Use **System area** to jump between review controls, HR, time, talent, payroll, integrations, analytics, gated previews, access and delivery. Under **Payroll → Partner delivery**, change the digest while holding the period fixed. The shared binding check rejects the mismatch. **Back to balance replay** restores your trace.

Eight topics run selected rules locally. The [feature map](../src/lib/navigation/feature-map.ts) also identifies services, optional infrastructure, restricted previews and scaffolds. The browser cannot contact a partner, run tests or transact with the application. Keep page and route links current with the [inventory check](../tests/unit/technical-coverage.test.ts) and [browser test](../tests/demo/feature-explorer.spec.ts).
