# Leave-balance release assurance

The HR systems owner must decide how much review to fund. QA supplies outcome evidence, people operations defines the balance rule, and the existing release approver decides whether the change ships. One fixture makes an employee-visible discrepancy reproducible and keeps the economics open to local measurement. [Case, business sources and evidence provenance](../../../demo/README.md)

## Booking impact

The HR reviewer should be able to explain why an apparently affordable trip needs another check before an update reaches employees. QA should receive a reproducible case without retyping the numbers. The model covers hypothetical whole days at eight hours each. It neither calculates policy entitlement nor approves leave.

1. Change the trip from nine days to ten. In the early reading, the display still covers it while the dated statement is eight hours short.
2. Review the fix, then test equal hours from the wrong date. A matching number alone does not clear the change.
3. Carry the plan and changed files into Technical review. Use the simulated trace and clock to distinguish identical readings, then return to the same plan. Keep the command-line replay checks for earlier examples.
4. Keep the previous [QA exercises](https://safetymp.github.io/HR-ERP/#exercises) accessible through their original bookmarks. Check for horizontal overflow at phone and desktop widths.
5. Recheck the corrected update as the release approver. Distinguish the risk of releasing a manager change based on the balance alone from the delay of holding a balance-only fix. Exercise both submission orders with the existing status rule. Retain the recommendation through Technical review and clear it when the trip or affected files change.

[Day-by-day checks](../../../tests/unit/leave-plan.test.ts) · [Planner and source trace tests](../../../tests/demo/leave-planner.spec.ts)

## Earlier case · Which statement applies?

The first decision concerns what the portal shows when Alex checks a leave balance. The later manager decision concerns a different question. An HR reviewer should be able to identify the risk of counting future hours, open the dated statements, and pass a reproducible note to QA. The release approver retains authority.

1. At phone and desktop widths, show the role, release decision, cutoff and start link on the opening page. The start link fits in the first viewport.
2. Build A shows 88 hours where the December 10 statement supports 72. Build B uses the statement in effect. A file with only a later statement leaves the current balance unknown.

[Opening and QA handoff tests](../../../tests/demo/effective-statement.spec.ts)

## Acceptance

1. Both revisions begin with an approved example showing 72 hours. Approving either revision from that example alone yields an incomplete sign-off.
2. Inspect pending or declined revision A. The portal shows 72 hours and the policy expects 80. Record a hold and compare this request against the historical run. Choosing a B run in the inspector leaves the original A request in place and identifies the different review conditions.
3. Check all three B states and sign off within the fixture. Vary a worksheet assumption and preserve the recommendation and worksheet when opening and returning from the inspector.
4. Open a direct inspector bookmark, reload it and return to the matching case. All six archived values match the original Chromium observations; both views fit a phone. The real services and balance query are linked for follow-up evidence.

A modeled sign-off supports the fixture only. Check actual balance postings and employee outcomes before release. Compare review time, escaped defects and delivery delays during the proposed four-week pilot. [Regression scenarios](../../../tests/demo/static-demo.spec.ts)

## Manager decision finality

The manager decision endpoint writes only when the employee reports to the acting manager, the tenant matches, and the stored request status is the source required by the Lean model. The model proves that a successful transition excludes a second successful decision. The PostgreSQL integration test sends an approval and a denial to the real service for the same request, checks for one success and one already-final error, and reads back the recorded status, note and manager.

The transaction preserves the existing permission and MFA checks. This change concerns decision finality. It does not calculate employee entitlements or change the balance history used by the portal. [Lean source](../../../formal/LeaveDecision.lean) · [Concurrent request test](../../../tests/integration/workflows/manager-leave-decision.integration.test.ts)

## From the employee case to a change review

QA needs a practical way to ask who still owes evidence when a change touches multiple services. The [worksheet](../../../docs/product/pto-effective-statement-review.md#review-the-files-in-an-update) connects People Operations' finding to the engineer's review. The release approver retains authority.

1. Pass the selected fictional reading to QA without retyping it.
2. Preserve distinct outcomes for the wrong day, wrong hours, missing data and indistinguishable records.
3. Keep all affected check owners visible when a corrected lookup accompanies a payroll change. Preserve the manifest’s classification and report unmapped paths for manual review.
4. Assign the worksheet checks in the browser. Changing the scenario invalidates earlier assignments. [CLI compatibility tests](../../../tests/unit/leave-case-replay.test.ts) continue to reject inconsistent historical examples.

[Path and outcome checks](../../../tests/unit/change-review.test.ts) · [Browser and QA assignment checks](../../../tests/demo/change-review.spec.ts)
