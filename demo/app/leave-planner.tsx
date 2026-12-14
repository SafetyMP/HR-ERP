import { useRef, useState, type RefObject } from "react";
import { ArrowRight, CalendarDays, Download, Plane, Undo2 } from "lucide-react";
import { changes } from "../../lib/qa/change-review";
import { leavePlan, scenarios } from "../../lib/qa/leave-plan";
import { downloadReview } from "./change-review";

function remaining(hours: number) {
  return hours < 0 ? Math.abs(hours) + " h short" : hours + " h left";
}

function Meter({
  label,
  hours,
  days,
}: {
  label: string;
  hours: number;
  days: number;
}) {
  return (
    <div className="lp-meter">
      <p>
        {label}
        <strong>{remaining(hours)}</strong>
      </p>
      <div aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            data-fill={
              i >= days
                ? "empty"
                : i * 8 < days * 8 + hours
                  ? "covered"
                  : "short"
            }
          >
            {i < days ? i + 1 : null}
          </span>
        ))}
      </div>
    </div>
  );
}

export function LeavePlanner({
  mainRef,
}: {
  mainRef: RefObject<HTMLElement | null>;
}) {
  const [days, setDays] = useState(10);
  const [reading, setReading] = useState<keyof typeof scenarios>("early");
  const [scope, setScope] = useState<keyof typeof changes>("leave");
  const [step, setStep] = useState<"plan" | "check" | "pass" | "hold">("plan");
  const title = useRef<HTMLHeadingElement>(null);
  const review = leavePlan(scope, reading, days);
  const { actualRemaining, portalRemaining, overstatement, finding, plan } =
    review;
  const passes = finding.result === "match";
  const checked = step !== "plan";
  const decided = step === "pass" || step === "hold";
  function advance(next: typeof step) {
    setStep(next);
    requestAnimationFrame(() => title.current?.focus());
  }
  function reset() {
    setDays(10);
    setScope("leave");
    setReading("early");
    advance("plan");
  }
  return (
    <div className="lp">
      <header>
        <div>
          <CalendarDays aria-hidden="true" />
          <strong>HR ERP</strong>
          <span>Release review</span>
        </div>
        <p className="lp-step">
          {decided
            ? "3 of 3 · HR response"
            : checked
              ? "2 of 3 · Evidence"
              : "1 of 3 · Trip plan"}
        </p>
      </header>
      <main data-case-opening="hr" tabIndex={-1} ref={mainRef}>
        <section className="lp-brief">
          <p className="lp-overline">People Operations · Fictional case</p>
          <h1 ref={title} tabIndex={-1}>
            {decided
              ? passes
                ? "The balance checks out."
                : "Hold this update."
              : checked
                ? "Which statement counts?"
                : "Would you release this HR update?"}
          </h1>
          {!checked ? (
            <>
              <p>
                HR ERP helps employers decide what to test and who should review
                a software change before employees rely on it.
              </p>
              <p className="lp-risk">
                You’re the HR reviewer. An AI assistant changed the paid time
                off (PTO) portal. Check it before the update goes live. An error
                could leave Alex rebooking flights and a manager scrambling to
                cover shifts.
              </p>
              <div className="lp-message">
                <b>Alex · December 10 at noon UTC</b>
                <p>
                  “I’m about to book a flight. Can I cover{" "}
                  {days === 10
                    ? "ten days"
                    : days + (days === 1 ? " day" : " days")}{" "}
                  off with the {finding.observed.balanceHours} hours I see
                  today?”
                </p>
              </div>
              <button className="lp-action" onClick={() => advance("check")}>
                Check the statement <ArrowRight aria-hidden="true" size={19} />
              </button>
            </>
          ) : !decided ? (
            <>
              <p>
                At noon on December 10, use the most recent statement already in
                effect. Check both the date and the hours shown in the portal.
              </p>
              <div className="lp-table">
                {review.rows.map((row) => (
                  <p key={row.asOfDate}>
                    <span>
                      Dec {Number(row.asOfDate.slice(8, 10))} ·{" "}
                      {row.asOfDate.slice(11, 16)} UTC
                    </span>
                    <b>{row.hours} h</b>
                  </p>
                ))}
              </div>
              <p className="lp-prompt">
                Should HR accept this balance or ask the quality team (QA) to
                investigate?
              </p>
              <div className="lp-actions">
                <button className="lp-action" onClick={() => advance("hold")}>
                  Hold for QA
                </button>
                <button className="lp-alt" onClick={() => advance("pass")}>
                  Pass the balance
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                <b>
                  {(step === "pass") === passes
                    ? "Your call fits the evidence."
                    : "Reconsider your call."}
                </b>{" "}
                {passes
                  ? "HR can now confirm the 72 hours in effect at noon. A manager still decides leave."
                  : overstatement
                    ? "The portal adds " +
                      overstatement +
                      " hours four days early. Ask QA to retest the same two statements before employees see the update."
                    : "The totals agree, but the portal cites December 14. A check of hours alone misses this date error."}
              </p>
              <p className="lp-consequence" aria-live="polite">
                {actualRemaining < 0
                  ? "Tell Alex the plan is " +
                    -actualRemaining +
                    " hours short today."
                  : "Tell Alex that today’s balance covers this plan."}
              </p>
              <label className="lp-field">
                What else changed?
                <select
                  value={scope}
                  onChange={(e) =>
                    setScope(e.target.value as keyof typeof changes)
                  }
                >
                  {Object.entries(changes).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </label>
              <div aria-live="polite" className="lp-assign">
                <b>
                  {plan.checks.length}{" "}
                  {plan.checks.length === 1 ? "check" : "checks"} to assign
                </b>
                <p>
                  {scope === "statement"
                    ? "Ask QA to repeat the check on the proposed release."
                    : scope === "leave"
                      ? "The release approver also needs evidence that two managers cannot record conflicting decisions."
                      : "A correct leave balance cannot clear the payroll change. Ask for separate pay run evidence."}
                </p>
                {plan.checks.map((check) => (
                  <details key={check.owner}>
                    <summary>{check.owner}</summary>
                    <p>{check.question}</p>
                    <code>{check.paths.join(", ")}</code>
                    <code>{check.command}</code>
                    <p>{check.limit}</p>
                  </details>
                ))}
              </div>
              <button
                className="lp-action"
                onClick={() => downloadReview(review, "leave-plan.json")}
              >
                <Download size={18} aria-hidden="true" />
                Download QA case
              </button>
              <p className="lp-note">
                No tests ran and no release was approved.
              </p>
              <details className="lp-replay">
                <summary>Replay the QA case locally</summary>
                <p>
                  In an installed HR ERP checkout, run this command with the
                  path to your downloaded case.
                </p>
                <code>
                  npm run review:change -- --replay ~/Downloads/leave-plan.json
                </code>
                <p>
                  QA can verify that the trip, statements and assigned checks
                  agree with the saved file. The release approver makes the
                  final decision.
                </p>
              </details>
            </>
          )}
        </section>
        <section aria-label="Leave estimate" className="lp-pass">
          <div className="lp-boarding">
            <span>
              <Plane aria-hidden="true" size={20} />
              {scenarios[reading]}
            </span>
            <span>10 DEC 2026</span>
          </div>
          <div className="lp-inner">
            <div className="lp-number">
              <div>
                <b>{finding.observed.balanceHours}</b> h
              </div>
              <p>
                Portal balance
                <br />
                dated Dec {Number(finding.observed.balanceAsOfDate?.slice(8))}
              </p>
            </div>
            <label className="lp-days">
              <span>Trip length</span>
              <select
                aria-label="Trip length"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1} {i ? "days" : "day"}
                  </option>
                ))}
              </select>
            </label>
            <p className="lp-math">
              {days} × 8 hours = {review.hours} h needed
            </p>
            <div aria-live="polite" aria-atomic="true">
              <Meter
                label="Portal estimate"
                days={days}
                hours={portalRemaining}
              />
              {checked && (
                <Meter
                  label={finding.expected.balanceHours + " h in effect at noon"}
                  days={days}
                  hours={actualRemaining}
                />
              )}
              <p className="lp-impact">
                {!checked
                  ? portalRemaining >= 0
                    ? "The trip appears to fit."
                    : "The portal shows a shortfall."
                  : actualRemaining < 0
                    ? portalRemaining >= 0
                      ? "Alex would book a trip on hours that aren’t available yet."
                      : "Alex needs more time than either balance covers."
                    : "Today’s balance covers this plan."}
              </p>
            </div>
            <p className="lp-small">
              Each number marks one eight-hour workday. This estimate doesn’t
              approve time off.
            </p>
          </div>
          <div className="lp-tail">
            {decided ? (
              <>
                <span>Compare another build</span>
                {(Object.keys(scenarios) as (keyof typeof scenarios)[])
                  .filter((key) => key !== reading)
                  .map((key) => (
                    <button
                      key={key}
                      onClick={() => {
                        setReading(key);
                        advance("check");
                      }}
                    >
                      {scenarios[key]}{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ))}
              </>
            ) : (
              <>
                <span>Try another plan</span>
                <p>
                  Switch between nine and ten days to see when one more day
                  matters.
                </p>
              </>
            )}
          </div>
        </section>
        {decided && (
          <section aria-labelledby="pilot-title" className="lp-pilot">
            <div>
              <p className="lp-overline">For the HR systems owner</p>
              <h2 id="pilot-title">Is a wider review worth funding?</h2>
            </div>
            <div>
              <p>
                For four weeks, ask QA to run the dated balance test alongside
                your current checklist. On the same changes, use HR ERP to
                assign extra checks by risk. Keep the current release approver.
              </p>
              <p>
                Compare errors caught, needless holds and review time. If the
                single test finds the same problems for less effort, keep it.
                Expand the review only if it catches additional risks worth the
                cost.
              </p>
            </div>
          </section>
        )}
      </main>
      <footer>
        <span>HR ERP · Synthetic training data only</span>
        {checked && (
          <button onClick={reset}>
            <Undo2 aria-hidden="true" size={16} />
            Start over
          </button>
        )}
        <a
          href="https://github.com/SafetyMP/HR-ERP"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source on GitHub <span className="sr-only">(opens a new tab)</span>
        </a>
      </footer>
    </div>
  );
}
