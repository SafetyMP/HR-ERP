import { useState } from "react";
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function ComparisonBars({
  caption,
  rows,
  maximum,
  format,
}: {
  caption: string;
  rows: { label: string; amount: number }[];
  maximum: number;
  format: (value: number) => string;
}) {
  return (
    <figure className="case-bars">
      <figcaption>{caption}</figcaption>
      <dl>
        {rows.map(({ label, amount }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <strong>{format(amount)}</strong>
              <span className="bar-track" aria-hidden="true">
                <span style={{ width: `${(amount / maximum) * 100}%` }} />
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function PilotControls() {
  const [changes, setChanges] = useState(24);
  const [minutes, setMinutes] = useState(15);
  const [budget, setBudget] = useState(600);
  const hourlyRate = 75;
  const capacity = (changes * minutes * hourlyRate) / 60;
  const threshold = (60 * budget) / (changes * hourlyRate);

  const [plan, setPlan] = useState<"focused" | "wider" | null>(null);
  return (
    <div className="pilot-controls">
      <p>
        {changes} changes × {minutes} minutes at $75/hour ·{" "}
        {dollars.format(budget)} pilot cost
      </p>
      <div className="case-review-actions">
        <button
          type="button"
          aria-pressed={minutes === 15}
          onClick={() => {
            setMinutes(15);
            setPlan(null);
          }}
        >
          15 minutes recovered
        </button>
        <button
          type="button"
          aria-pressed={minutes === 30}
          onClick={() => {
            setMinutes(30);
            setPlan(null);
          }}
        >
          30 minutes recovered
        </button>
      </div>
      <details>
        <summary>Adjust pilot assumptions</summary>
        <div className="case-inputs">
          <label htmlFor="pilot-changes">
            Changes reviewed <span>{changes}</span>
            <input
              id="pilot-changes"
              type="range"
              min="1"
              max="80"
              value={changes}
              onChange={(e) => {
                setChanges(Number(e.target.value));
                setPlan(null);
              }}
            />
          </label>
          <label htmlFor="pilot-minutes">
            Minutes saved per change <span>{minutes}</span>
            <input
              id="pilot-minutes"
              type="range"
              min="0"
              max="60"
              value={minutes}
              onChange={(e) => {
                setMinutes(Number(e.target.value));
                setPlan(null);
              }}
            />
          </label>
          <label htmlFor="pilot-budget">
            Pilot cost <span>{dollars.format(budget)}</span>
            <input
              id="pilot-budget"
              type="range"
              min="0"
              max="3000"
              step="25"
              value={budget}
              onChange={(e) => {
                setBudget(Number(e.target.value));
                setPlan(null);
              }}
            />
          </label>
        </div>
      </details>
      <ComparisonBars
        caption="Four-week capacity value and pilot cost"
        maximum={Math.max(capacity, budget, 1)}
        rows={[
          { label: "Reviewer time recovered", amount: capacity },
          { label: "Pilot cost", amount: budget },
        ]}
        format={(value) => dollars.format(value)}
      />
      <div className="case-totals" aria-live="polite">
        <div>
          <small>Capacity value less pilot cost</small>
          <strong>{dollars.format(capacity - budget)}</strong>
        </div>
        <div>
          <small>Break-even time per change</small>
          <strong>
            {threshold.toLocaleString("en-US", { maximumFractionDigits: 1 })}{" "}
            min
          </strong>
        </div>
      </div>
      <p className="case-note">
        Illustrative assumptions. Reviewer hours saved × $75/hour gives the
        value of time available for other work. Include setup, training and
        operation in pilot cost. Check whether reviewers can use that capacity
        and whether failures still reach release before expanding.
      </p>

      <div className="case-review-actions">
        <button
          type="button"
          aria-pressed={plan === "focused"}
          onClick={() => setPlan("focused")}
        >
          Keep the single test
        </button>
        <button
          type="button"
          aria-pressed={plan === "wider"}
          onClick={() => setPlan("wider")}
        >
          Pilot wider review
        </button>
      </div>
      {plan && (
        <p className="pilot-choice" role="status">
          {plan === "focused"
            ? "Keep the date test and existing checklist. Track defects outside the balance lookup, including missed payroll checks."
            : capacity < budget
              ? "Reviewer time alone falls short by " +
                dollars.format(budget - capacity) +
                ". Identify which extra errors would justify that cost before funding a pilot."
              : "The time estimate covers the pilot cost. Compare missed errors and needless holds before expanding."}{" "}
          Funding never approves a release.
        </p>
      )}
    </div>
  );
}
