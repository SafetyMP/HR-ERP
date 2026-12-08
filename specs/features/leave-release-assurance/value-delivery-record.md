# Leave-balance release assurance

The HR systems owner must decide how much review to fund. QA supplies outcome evidence, people operations defines the balance rule, and the existing release approver decides whether the change ships. One fixture makes an employee-visible discrepancy reproducible and keeps the economics open to local measurement. [Case, business sources and evidence provenance](../../../demo/README.md)

## Acceptance

1. Both revisions begin with an approved example showing 72 hours. Approving either revision from that example alone yields an incomplete sign-off.
2. Inspect pending or declined revision A. The portal shows 72 hours and the policy expects 80. Record a hold and compare this request against the historical run. Choosing a B run in the inspector leaves the original A request in place and identifies the different review conditions.
3. Check all three B states and sign off within the fixture. Vary a worksheet assumption and preserve the recommendation and worksheet when opening and returning from the inspector.
4. Open a direct inspector bookmark, reload it and return to the matching case. All six archived values match the original Chromium observations; both views fit a phone. The real services and balance query are linked for follow-up evidence.

A modeled sign-off supports the fixture only. Check actual balance postings and employee outcomes before release. Compare review time, escaped defects and delivery delays during the proposed four-week pilot. [Regression scenarios](../../../tests/demo/static-demo.spec.ts)

## Manager decision finality

The manager decision endpoint writes only when the employee reports to the acting manager, the tenant matches, and the stored request status is the source required by the Lean model. The model proves that a successful transition excludes a second successful decision. The PostgreSQL integration test sends an approval and a denial to the real service for the same request, checks for one success and one already-final error, and reads back the recorded status, note and manager.

The transaction preserves the existing permission and MFA checks. This change concerns decision finality. It does not calculate employee entitlements or change the balance history used by the portal. [Lean source](../../../formal/LeaveDecision.lean) · [Concurrent request test](../../../tests/integration/workflows/manager-leave-decision.integration.test.ts)
