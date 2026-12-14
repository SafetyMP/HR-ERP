import { useState } from "react";
import { requiredLeaveSource } from "../../lib/leave/decision-source.generated";
import type { leavePlan } from "../../lib/qa/leave-plan";

type Decision = "APPROVED" | "DENIED";
const words = { APPROVED: "approval", DENIED: "denial" };

// Two tabs submit opposite decisions against one synthetic pending request.
// Use the same generated source-status rule as the manager service.
function replay(first: Decision) {
  const second = first === "APPROVED" ? "DENIED" : "APPROVED";
  let state: keyof typeof requiredLeaveSource = "PENDING";
  const attempts = [first, second] as const;
  const results = attempts.map((target) => {
    const accepted = requiredLeaveSource[target] === state;
    if (accepted) state = target;
    return { target, accepted };
  });
  return {
    results,
    passed: results[0].accepted && !results[1].accepted,
  };
}

export function ReleaseRound({
  review,
}: {
  review: ReturnType<typeof leavePlan>;
}) {
  const [first, setFirst] = useState<Decision | null>(null);
  const [choice, setChoice] = useState<"release" | "hold" | null>(null);
  const report = first && replay(first);
  const { plan, change, finding } = review;
  const open = plan.checks.filter(({ owner }) => {
    if (owner === "QA") return finding.result !== "match";
    if (owner === "Leave administrator") return !report?.passed;
    return true;
  });
  const owners = open.map((c) => c.owner).join(" and ");
  const ready = open.length === 0 && plan.unmapped.length === 0;
  const manager = change === "leave";
  return (
    <section className="lp-round" aria-label="Release decision">
      <p>
        <b>
          {plan.checks.length - open.length} of {plan.checks.length} checks
          supported
        </b>
        {" · "}
        {ready ? "All listed checks covered" : "Still due from " + owners}
      </p>
      <p>
        {manager
          ? "A manager has the same request open in two tabs. One submits an approval, the other a denial. What will the team see when it plans shift cover?"
          : change === "statement"
            ? "The team split out the other changes. Should employees wait for tests of features that stayed the same?"
            : "This update also changes pay. The leave team has no results for the pay run. You can compare a smaller release above."}
      </p>
      <div className="lp-actions">
        <button
          className="lp-alt"
          aria-pressed={choice === "release"}
          onClick={() => setChoice("release")}
        >
          Release this update
        </button>
        <button
          className="lp-alt"
          aria-pressed={choice === "hold"}
          onClick={() => setChoice("hold")}
        >
          Hold for evidence
        </button>
      </div>
      <div role="status">
        {choice && (
          <p className="lp-verdict">
            <b>
              {ready
                ? choice === "release"
                  ? "Supported in this exercise."
                  : "An unnecessary hold in this exercise."
                : choice === "release"
                  ? "You released with a gap."
                  : "A check is still missing."}
            </b>{" "}
            {ready
              ? manager
                ? first === "APPROVED"
                  ? "One decision stood. The manager arranges cover for the test employee. A later denial can’t put them back on the schedule."
                  : "One decision stood. The test employee stays on the schedule. The second tab can’t promise them the day off."
                : "Only the lookup changed. QA checked its date and hours. Waiting for unrelated tests would delay the fix."
              : manager
                ? "A correct balance can’t tell you whether Alex and the shift planner will get conflicting answers. Ask the leave administrator to try both submissions."
                : "Request evidence from " +
                  owners +
                  " before this version goes out."}
          </p>
        )}
      </div>
      {manager && (
        <div className="lp-tabs">
          <b>Leave administrator · Simulate two tabs</b>
          <p>Choose which submission arrives first on a fresh test request.</p>
          <div className="lp-actions">
            {(["APPROVED", "DENIED"] as const).map((target) => (
              <button
                className="lp-alt"
                key={target}
                aria-pressed={first === target}
                onClick={() => {
                  setFirst(target);
                  setChoice(null);
                }}
              >
                {target === "APPROVED" ? "Approval first" : "Denial first"}
              </button>
            ))}
          </div>
          <div role="status">
            {report && (
              <div className="lp-tab-report">
                {report.results.map(({ target, accepted }, i) => (
                  <p key={target}>
                    Tab {i + 1} · {words[target]}{" "}
                    <strong>{accepted ? "Recorded" : "Blocked"}</strong>
                  </p>
                ))}
                <p>
                  {report.passed
                    ? "Only a pending request can change. The second tab cannot overwrite the first."
                    : "The result needs investigation."}{" "}
                  Use this result to decide above.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      <p className="lp-note">
        Simulation only. A real release needs test results from the actual
        update. Alex still needs a manager’s decision.
      </p>
    </section>
  );
}
