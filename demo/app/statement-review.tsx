import { useEffect, useRef, useState } from "react";
import { balanceRead, checkPtoRead } from "../../lib/qa/pto-release-check";

const cutoff = new Date("2026-12-10T12:00:00.000Z");
const current = { id: "PTO-1210", asOfDate: cutoff, hours: 72 };
const planned = {
  id: "PTO-1214",
  asOfDate: new Date("2026-12-14T00:00:00.000Z"),
  hours: 88,
};
const trials = {
  "future-first": {
    label: "Build A · Two statements",
    build: "A",
    state: "Effective and future-dated statements both present",
    rows: [current, planned],
    observed: planned,
  },
  effective: {
    label: "Build B · Same two statements",
    build: "B",
    state: "Effective and future-dated statements both present",
    rows: [current, planned],
    observed: current,
  },
  "future-only": {
    label: "Build A · No effective statement",
    build: "A",
    state: "Only a future-dated statement present",
    rows: [planned],
    observed: planned,
  },
} as const;
type Trial = keyof typeof trials;
type Answer = "hold" | "pass";
const quantity = (row: { hours: number } | null) =>
  row ? `${row.hours} h` : "No effective statement";

export function StatementReview({
  onHandoff,
}: {
  onHandoff: (reading: "early" | "corrected" | "unsupported") => void;
}) {
  const [trial, setTrial] = useState<Trial>("future-first");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const open = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const outcome = useRef<HTMLHeadingElement>(null);
  const packet = trials[trial];
  const check = checkPtoRead(packet.rows, cutoff, balanceRead(packet.observed));
  const expected =
    check.expected.balanceHours === null
      ? null
      : { hours: check.expected.balanceHours };
  const agrees = check.result === "match";
  const title = agrees ? "This balance check passes" : "Hold this build for QA";
  const owner = agrees ? "Release approver" : "QA release reviewer";
  const next = agrees
    ? "Share the passing fixture with the release approver. Other release checks still apply."
    : "Ask QA to reproduce the employee’s view at the captured read time. Do not use the later statement as the current balance.";

  useEffect(() => {
    if (step === 2) question.current?.focus();
    if (step === 3) outcome.current?.focus();
  }, [step]);

  function reset() {
    setAnswer(null);
    setStep(1);
  }
  function download() {
    const note = [
      "SYNTHETIC · HR-ERP release check · Employee PTO statement",
      `Candidate: Build ${packet.build}`,
      `Fixture state: ${packet.state}`,
      `Read cutoff: ${cutoff.toISOString()}`,
      `Observed: ${quantity(packet.observed)} · ${check.observed.balanceAsOfDate}`,
      `Expected: ${quantity(expected)}${expected ? ` · ${check.expected.balanceAsOfDate}` : " — absence is not zero hours"}`,
      `People Operations recommendation: ${title}.`,
      `Next owner: ${owner}. ${next}`,
      "Not a release approval or leave decision. No employee record was changed.",
      "",
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([note], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "hr-erp-synthetic-pto-release-note.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const sources = (
    <ul className="statement-records" aria-label="HR statements in the packet">
      {packet.rows.map((row) => (
        <li key={row.id}>
          <b>
            {row.id} · {quantity(row)}
          </b>
          <span>
            Effective {row.asOfDate.toISOString().slice(0, 10)} at{" "}
            {row.asOfDate.toISOString().slice(11, 16)} UTC
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <section
      id="statement-review"
      className="statement-review"
      aria-labelledby="statement-review-title"
    >
      <header>
        <p className="case-kicker">
          People Operations · Synthetic release check
        </p>
        <h2 id="statement-review-title" tabIndex={-1}>
          Can this balance go live?
        </h2>
        <p>
          Start with Build A. Open the packet to see when each statement takes
          effect. After you make your call, try Build B with the same records
          and check whether your recommendation changes.
        </p>
        <p className="case-note">
          This exercise does not approve leave, earn hours, or release software.
        </p>
        <p>
          <a href="#change-review">Plan the QA checks for a change</a>
        </p>
        <p>
          <a href="#balance-replay">Compare three builds at the cutoff</a>
        </p>
      </header>
      <div className="statement-desk">
        <ol className="statement-steps" aria-label="Release review steps">
          {["Read the packet", "Make the call", "Check the handoff"].map(
            (label, i) => (
              <li
                key={label}
                aria-current={step === i + 1 ? "step" : undefined}
              >
                {i + 1}. {label}
              </li>
            ),
          )}
        </ol>
        <label htmlFor="statement-packet">QA packet</label>
        <select
          id="statement-packet"
          value={trial}
          onChange={(event) => {
            setTrial(event.target.value as Trial);
            reset();
          }}
        >
          {Object.entries(trials).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
        <p className="statement-capture">
          <b>Dec 10 · 12:00 UTC</b>
          <span>
            Build {packet.build} shows Alex {quantity(packet.observed)} as of{" "}
            {check.observed.balanceAsOfDate}.
          </span>
        </p>
        <button
          type="button"
          className="statement-primary"
          ref={open}
          hidden={step !== 1}
          onClick={() => setStep(2)}
        >
          Open the QA packet
        </button>
        {step === 2 && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (answer) setStep(3);
            }}
          >
            <h3 tabIndex={-1} ref={question}>
              What would you tell the release approver?
            </h3>
            {sources}
            <fieldset>
              <legend>Recommendation for this check</legend>
              {(
                [
                  ["pass", "Pass this balance check"],
                  ["hold", "Hold this balance check"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="statement-answer">
                  <input
                    type="radio"
                    name="statement-answer"
                    value={key}
                    required
                    checked={answer === key}
                    onChange={() => setAnswer(key)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <button type="submit" className="statement-primary">
              Check my recommendation
            </button>
          </form>
        )}
        {step === 3 && (
          <section
            className="statement-outcome"
            aria-labelledby="statement-handoff-title"
          >
            <h3 id="statement-handoff-title" tabIndex={-1} ref={outcome}>
              Release handoff
            </h3>
            <p>
              <b>
                {answer === (agrees ? "pass" : "hold")
                  ? "Your call fits the evidence."
                  : "Compare your call with the statement dates."}
              </b>
            </p>
            <dl>
              <div>
                <dt>Candidate and fixture</dt>
                <dd>
                  Build {packet.build} · {packet.state}
                </dd>
              </div>
              <div>
                <dt>Captured read time</dt>
                <dd>{cutoff.toISOString().slice(0, 10)} at 12:00 UTC</dd>
              </div>
              <div>
                <dt>Build showed</dt>
                <dd>{quantity(packet.observed)}</dd>
              </div>
              <div>
                <dt>Supported at the cutoff</dt>
                <dd>{quantity(expected)}</dd>
              </div>
            </dl>
            <p>
              <b>{title}.</b> <b>Next owner: {owner}.</b> {next}
            </p>
            {!expected && (
              <p>
                No effective statement means no supported number, not zero
                hours.
              </p>
            )}
            <details>
              <summary>Review the dated statements</summary>
              {sources}
            </details>
            <div className="statement-buttons">
              <button
                type="button"
                className="statement-primary"
                onClick={download}
              >
                Download QA note
              </button>
              <button
                type="button"
                className="statement-secondary"
                onClick={() => {
                  reset();
                  requestAnimationFrame(() => open.current?.focus());
                }}
              >
                Try this packet again
              </button>
            </div>
            <p>
              <a
                href="#change-review"
                onClick={() =>
                  onHandoff(
                    trial === "effective"
                      ? "corrected"
                      : trial === "future-only"
                        ? "unsupported"
                        : "early",
                  )
                }
              >
                Send this reading to the QA worksheet
              </a>
            </p>
            <details>
              <summary>Start with the single regression test</summary>
              <p>
                Run the cutoff check in CI alongside the release note. Compare
                misses, unnecessary holds and reviewer time before paying for a
                broader harness. Keep the one test if it catches this error just
                as reliably.
              </p>
            </details>
          </section>
        )}
      </div>
    </section>
  );
}
