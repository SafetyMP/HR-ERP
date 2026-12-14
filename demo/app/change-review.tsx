import { useState } from "react";
import { SourceLink } from "./source-link";
import { changes, readings, reviewExample } from "../../lib/qa/change-review";
import type { BalanceRead } from "../../lib/qa/pto-release-check";

export type Reading = keyof typeof readings;
const actions = {
  "wrong-hours": "Hold the update. The hours are unsupported.",
  "wrong-day": "Hold the update. The hours match a different day.",
  "trace-required": "Ask for a trace. Two statements look identical on screen.",
  match: "The displayed fields match. Review the other changes separately.",
};
function display(read: BalanceRead) {
  return read.balanceHours === null
    ? "No statement"
    : read.balanceHours + " h · " + read.balanceAsOfDate;
}

function FollowUp({ review }: { review: ReturnType<typeof reviewExample> }) {
  const [assigned, setAssigned] = useState<string[]>([]);
  const [requested, setRequested] = useState(false);
  const { plan, finding } = review;
  const open = plan.checks.filter((check) => !assigned.includes(check.owner));
  return (
    <div className="qa-assign">
      <h3>Who still needs the case?</h3>
      <p>
        Route the work to each owner. This rehearsal does not send a message or
        run tests.
      </p>
      {plan.checks.map(({ owner }) => (
        <button
          key={owner}
          type="button"
          className="statement-secondary"
          aria-pressed={assigned.includes(owner)}
          onClick={() =>
            setAssigned(
              assigned.includes(owner)
                ? assigned.filter((name) => name !== owner)
                : [...assigned, owner],
            )
          }
        >
          {assigned.includes(owner) ? "Assigned to " : "Assign to "}
          {owner}
        </button>
      ))}
      <p role="status">
        {open.length
          ? "Awaiting assignment · " + open.map(({ owner }) => owner).join(", ")
          : "Everyone has a check. The approver still needs the results."}
      </p>
      {finding.result === "trace-required" && (
        <>
          <button
            type="button"
            className="statement-primary"
            onClick={() => setRequested(true)}
          >
            Ask QA for the selected time
          </button>
          {requested && (
            <p role="status">
              Simulated response · The two readings are at{" "}
              {finding.possibleTimes
                .map((time) => time.slice(11, 16))
                .sort()
                .join(" and ")}{" "}
              UTC. This build selected{" "}
              {review.rows[
                readings[review.reading].shown === "current" ? 0 : 1
              ].asOfDate.slice(11, 16)}
              , already in effect at noon. The other checks stay open.
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function ChangeReview({
  reading,
  onReading,
}: {
  reading: Reading;
  onReading: (reading: Reading) => void;
}) {
  const [change, setChange] = useState<keyof typeof changes>("leave");
  const review = reviewExample(change, reading);
  const { plan, finding } = review;
  return (
    <section
      id="change-review"
      className="pto-replay hr-plan"
      aria-labelledby="plan-title"
      tabIndex={-1}
    >
      <p className="case-kicker">QA worksheet · Fictional change</p>
      <h2 id="plan-title">What else did the agent change?</h2>
      <p>
        People Operations sent Alex’s leave balance to QA. You own the release
        check. Try a corrected balance, then add a payroll change. Who still
        owes you evidence?
      </p>
      <div className="pto-inputs">
        <label>
          Files in the update
          <select
            value={change}
            onChange={(e) => setChange(e.target.value as keyof typeof changes)}
          >
            {Object.entries(changes).map(([key, input]) => (
              <option key={key} value={key}>
                {input.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Alex’s portal reading
          <select
            value={reading}
            onChange={(e) => onReading(e.target.value as Reading)}
          >
            {Object.entries(readings).map(([key, input]) => (
              <option key={key} value={key}>
                {input.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="hr-decision"
        data-outcome={finding.result}
        aria-live="polite"
        aria-atomic="true"
      >
        <strong>{actions[finding.result]}</strong>
        <p>
          December 10, 2026 at noon UTC · {plan.checks.length}{" "}
          {plan.checks.length === 1 ? "check" : "checks"} to assign
        </p>
        <dl>
          <div>
            <dt>Portal</dt>
            <dd>{display(finding.observed)}</dd>
          </div>
          <div>
            <dt>Effective</dt>
            <dd>{display(finding.expected)}</dd>
          </div>
        </dl>
      </div>
      <details>
        <summary>Inspect the dated statements</summary>
        {review.rows.map((row) => (
          <p key={row.asOfDate}>
            {row.asOfDate.slice(0, 16).replace("T", " ")} UTC · {row.hours} h
          </p>
        ))}
      </details>
      <ol aria-label="Checks to assign">
        {plan.checks.map((check) => (
          <li key={check.owner}>
            <div>
              <h3>{check.owner}</h3>
              {check.paths.map((path) => (
                <SourceLink key={path} path={path}>
                  {path}
                </SourceLink>
              ))}
            </div>
            <div>
              <p>{check.question}</p>
              <details>
                <summary>Test and scope</summary>
                <p>{check.limit}</p>
                <code>{check.command}</code>
              </details>
            </div>
          </li>
        ))}
      </ol>
      <p>{plan.scope}</p>
      <p className="hr-references">
        <SourceLink path="lib/qa/change-review.ts">reviewPaths</SourceLink> ·{" "}
        <SourceLink path="tests/unit/change-review.test.ts">
          Reviewer assignment tests
        </SourceLink>{" "}
        · <SourceLink />
      </p>
      <FollowUp key={change + "-" + reading} review={review} />
    </section>
  );
}
