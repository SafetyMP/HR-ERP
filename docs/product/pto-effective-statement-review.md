# PTO statements: what can Alex count on today?

Alex is considering ten eight-hour days away. A candidate build shows 88 hours from a later statement; the effective statement at the captured read time says 72. The release approver needs a small reproducible finding, not a reconstruction of the payroll policy. If all statements are dated in the future, the portal should show no effective statement, not zero hours.

## What current public projects changed

| Source | Product decision |
| --- | --- |
| Frappe HR’s leave service explicitly asks for a date and distinguishes a displayed balance from leave available for consumption.[1] Its allocation-expiry test checks that distinction on a dated request.[2] | Keep “what HR recorded at this time” separate from “what the employee could book on a future date.” Don’t infer PTO entitlement or bookability from a portal balance. |
| Odoo’s time-off implementation selects allocations valid at a given target date.[3] | Date-aware time off is already available in broader HR tools. Add the smallest date constraint to HR-ERP’s existing read-only statement; do not add an accrual, booking or carryover module. |

The source readings describe peer behavior; they do not establish parity or measured advantage.

## What changes in the application

The employee PTO summary captures the UTC read instant and asks for the latest stored `asOfDate` **at or before** that cutoff. The authenticated employee and tenant checks, recent recorded dates, response shape and manager decisions do not change. Exactly-at-cutoff is effective. A future-only history yields a `null` balance and date while preserving recorded time-off activity; a real zero stays zero. This is a recorded statement, not a forecast or a leave approval. The feature does not define locale-specific accrual schedules, backfill semantics, or an external payroll policy.

The regression test produced 88 instead of 72 before the fix. A separate disposable PGlite run used the actual Prisma service and the relevant table columns: latest-date-only selected 88; the fixed handler returned 72, returned a missing balance alongside recorded dates, and returned zero for an effective zero. The test also rejected access to an employee outside the supplied tenant. This scoped test is not a full PostgreSQL migration, row-level security certification, or end-to-end production HR test. Lean supplies the inclusive comparison token and proves that a future date cannot satisfy the model; it does not prove payroll accuracy or production authorization.

## What changes in the walkthrough

In the [leave planner](https://safetymp.github.io/HR-ERP/), compare nine days with ten. The portal estimates eight hours left after a ten-day trip. The statement in effect at noon puts the same plan eight hours short. Choose a hold or pass to see what HR can tell Alex, then change the review scope and [open the technical review](../../demo/README.md#replay-the-planner).

The following sections cover [earlier QA exercises](https://safetymp.github.io/HR-ERP/#exercises) available by bookmark. Choose **Back to leave planner** to start a fresh trip. The examples are synthetic and take no action on an employee record or release.

## Replay a synthetic QA case

A release reviewer can check [three candidate builds](https://safetymp.github.io/HR-ERP/#balance-replay) using the [summary response fields](../../src/lib/pto/pto-summary-types.ts). Each build sees the same small history for one fictional employee. Build A always takes the latest stored statement. Build B uses the effective statement selector. Build C substitutes zero when the effective statement is missing. These are simulations. The existing service and its authorization rules are unchanged.

| What to try | Evidence at 11:59:59.999 UTC | What changes at noon |
| --- | --- | --- |
| Equal hours on different dates | Build A reports Dec 10 a millisecond early. A comparison of hours alone would pass. | Dec 10 becomes effective. |
| Two identical readings today | The 09:00 and noon rows both project to Dec 10 and 72 hours. Even a field match cannot identify the selected row. Request the query trace. | Both rows are now effective. The source of the result is still ambiguous. |
| First statement shows zero | Build B reports absence. A and C show unsupported zeroes. | Zero is now supported by the dated statement. |

Request a trace for each build at the same cutoff. The [checker](../../lib/qa/pto-release-check.ts) receives the complete synthetic history and compares two visible fields. The [simulated selection trace](../../demo/app/pto-replay.ts) exposes the exact row separately so a reviewer can test whether the build used it too soon. Changing the history or clock clears the previous trace. The retest buttons rerun the same candidate on the other side of the cutoff.

The grader recomputes the expected day and hours without relying on the candidate selector. The earlier exercise compared synthetic row IDs that the employee response does not carry. The new exercise treats ambiguous matches as a request for evidence. A [Playwright trace](https://playwright.dev/docs/trace-viewer) can reconstruct browser activity. Identifying the database row also requires evidence from the service or query.

Run `npx vitest run tests/unit/pto-release-check.test.ts tests/unit/pto-summary-effective.test.ts` for the examples and a comparison against the service with a mocked database. [Lean](../../formal/PtoStatement.lean) proves the abstract limit for two rows with identical projections and opposite applicability. It does not verify the browser, the data source or the query implementation.

## Compare against the actual incumbent

One focused automated regression test can block this defect without a broader review UI. For that reason, make the dated query test the first control. Use the walkthrough to test whether reviewers can explain an unfamiliar evidence mismatch to the approver. Compare a competent ticket template plus the same focused test with the template generated by this demo. Use unfamiliar cases to score false sign-offs, unnecessary holds, days/hours or time-zone confusion, and time to a usable QA handoff. Keep the simpler workflow if it is as reliable with less effort. No stakeholder pilot has run.

## Sources

[1] https://github.com/frappe/hrms/blob/c1504e8ca366dadc5340ce3dc4224d6118e69e38/hrms/hr/doctype/leave_application/leave_application.py — frappe/hrms: frappe
    > "Returns leave balance till date"
[2] https://github.com/frappe/hrms/blob/c1504e8ca366dadc5340ce3dc4224d6118e69e38/hrms/hr/doctype/leave_application/test_leave_application.py — frappe/hrms: frappe-tests
    > "employee.name, leave_type.name, nowdate(), add_days(nowdate(), 8), for_consumption=True"
[3] https://github.com/odoo/odoo/blob/aaadfb9f8a49d41f0ba14c3000797f35daaf64b7/addons/hr_holidays/models/hr_leave_type.py — Odoo: date-aware time off allocation
    > "We only need the allocation that are valid at the given date"

## Review the files in an update

People Operations can ask whether Alex saw the right hours. The QA lead must also check whether the same change affected a manager decision or the payroll run. [Open the QA worksheet](https://safetymp.github.io/HR-ERP/#change-review), or use **Send this reading to the QA worksheet** after reviewing the employee case. The reading comes from the selected fictional build. The file list is a separate simulation.

1. Choose **Corrected lookup**. The portal matches the effective statement.
2. Choose **Balance, pay run and calculation**. The balance result stays the same. Three owners now need to run checks. Open **Test and scope** for the relevant commands and limits.
3. Try **Identical readings**. The response cannot establish which row supplied the balance. Ask for the selected timestamp. Choose **Ask QA for the selected time**. The simulated response distinguishes noon from the other statement at 15:00 UTC.
4. Assign the listed checks in the worksheet. A new build or change scope starts a fresh assignment list. No messages are sent and no tests run in the employee system.

### Plan a local review

On a development branch, make sure your local `origin/main` reference is current. Run `npm run review:change`. For machine-readable output use `npm run --silent review:change`. The command reads the merge base, the checkout including local changes and non-ignored untracked filenames. It never contacts the remote. Keep output local if filenames are sensitive. A missing merge base stops the command.

- **governance** gives the existing manifest classifier’s suggestion for all changed paths. The ordinary governance and release gates still apply.
- **plan.checks** links the [reviewed paths](../../lib/qa/change-review.ts) to responsible roles, named tests and limits. These include the balance service, its selector and checker, the manager decision service, payroll runner and calculation entry point. The worksheet never runs these commands. Inspect results and follow up on skipped checks, especially when the integration database is unavailable.
- **plan.unmapped** lists every other path for manual review, including unrecognized changes inside a familiar directory. An empty test list means there was no match. It is never clearance to merge.

For comparison, use the existing `npm run governance:lint` report alone and then the worksheet on the same changes. Count missed owners and mismatched tests before comparing review time.
