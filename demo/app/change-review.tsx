import { useState } from "react";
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

export function downloadReview(
  review: ReturnType<typeof reviewExample>,
  file: string,
) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(review, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const file = "hr-review.json";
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
              <code>{check.paths.join(", ")}</code>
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
      <button
        type="button"
        className="statement-primary"
        onClick={() => downloadReview(review, file)}
      >
        Download QA worksheet
      </button>
      <details>
        <summary>Replay with engineering</summary>
        <p>
          From an installed HR-ERP checkout, use the path to your saved example.
          The command rebuilds the exercise and adds the repository’s suggested
          review tier.
        </p>
        <code>npm run review:change -- --replay ~/Downloads/{file}</code>
        <p>
          Run <code>npm run review:change</code> without a file to plan checks
          for your local changes. Review every unmapped path manually.
        </p>
      </details>
    </section>
  );
}
