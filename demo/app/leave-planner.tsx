import { useRef, useState, type RefObject } from "react";
import { ArrowRight, CalendarDays, Plane, Undo2 } from "lucide-react";
import { changes } from "../../lib/qa/change-review";
import { leavePlan, scenarios } from "../../lib/qa/leave-plan";
import { BalanceReplay } from "./balance-replay";
import { ReleaseRound } from "./release-round";
import { PilotControls } from "./pilot-controls";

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
  const [release, setRelease] = useState(false);
  const [technical, setTechnical] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const shown = release ? "corrected" : reading;
  const review = leavePlan(scope, shown, days);
  const { actualRemaining, portalRemaining, overstatement, finding, plan } =
    review;
  const passes = finding.result === "match";
  const checked = step !== "plan";
  const decided = step === "pass" || step === "hold";
  function openQA() {
    setTechnical(true);
    requestAnimationFrame(() => {
      const section = document.getElementById("replay-heading");
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: "start" });
    });
  }
  function closeQA() {
    setTechnical(false);
    requestAnimationFrame(() => title.current?.focus());
  }
  function advance(next: typeof step, reviewing = false) {
    setRelease(reviewing);
    setTechnical(false);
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
        <button
          type="button"
          className="lp-technical"
          aria-expanded={technical}
          onClick={openQA}
        >
          Technical review
        </button>
        <p className="lp-step">
          {release
            ? "4 of 4 · Release decision"
            : decided
              ? "3 of 4 · HR response"
              : checked
                ? "2 of 4 · Evidence"
                : "1 of 4 · Trip plan"}
        </p>
      </header>
      <main data-case-opening="hr" tabIndex={-1} ref={mainRef}>
        <section className="lp-brief">
          <p className="lp-overline">People Operations · Fictional case</p>
          <h1 ref={title} tabIndex={-1}>
            {release
              ? "Can this fix go live?"
              : decided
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
                You’re the HR reviewer. An AI assistant changed the paid time
                off (PTO) portal. Your usual check is to try one employee’s
                request.
              </p>
              <p className="lp-risk">
                Use HR ERP to decide who should review each change before the
                update goes live. A mistake could leave Alex rebooking flights
                and a manager scrambling to cover shifts.
              </p>
              <div className="lp-message">
                <b>Alex · December 10 at noon UTC</b>
                <p>
                  “The portal shows {finding.observed.balanceHours} hours dated
                  December {Number(finding.observed.balanceAsOfDate?.slice(8))}.
                  Can I book a flight today for{" "}
                  {days === 10
                    ? "ten days"
                    : days + (days === 1 ? " day" : " days")}{" "}
                  off?”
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
              {release ? (
                <p>
                  You’re the release approver. QA repeated Alex’s {days}-day
                  test at noon on December 10. The fix now shows{" "}
                  {finding.observed.balanceHours} hours from the right
                  statement.{" "}
                  {actualRemaining < 0
                    ? "The trip is still " + -actualRemaining + " hours short."
                    : "The trip fits."}
                </p>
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
                  {actualRemaining >= 0 && !passes && (
                    <p>
                      {overstatement
                        ? "Try ten days instead. The portal would still say yes even though Alex would be eight hours short."
                        : "The trip fits. A reviewer who tried only Alex’s request would miss the wrong date."}
                    </p>
                  )}
                  <button
                    className="lp-action lp-next"
                    onClick={() => advance(step, true)}
                  >
                    {passes
                      ? "Make the release decision"
                      : "Review the corrected update"}{" "}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </>
              )}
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
              {release && (
                <ReleaseRound key={[scope, days].join("-")} review={review} />
              )}
              <div className="lp-assign" aria-live="polite">
                {release ? (
                  <b>Who tests what?</b>
                ) : (
                  <>
                    <b>
                      {plan.checks.length}{" "}
                      {plan.checks.length === 1 ? "check" : "checks"} to assign
                    </b>
                    <p>
                      {scope === "statement"
                        ? "Ask QA to repeat the check on the proposed release."
                        : scope === "leave"
                          ? "The next update also changes how managers respond to leave requests."
                          : "A correct leave balance cannot clear the payroll change. Ask for separate pay run evidence."}
                    </p>
                  </>
                )}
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
                aria-expanded={technical}
                onClick={openQA}
              >
                Ask QA to trace the balance{" "}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <p className="lp-note">
                Run the extra check here. The release approver keeps the final
                decision.
              </p>
              {release && (
                <button className="lp-technical" onClick={() => advance(step)}>
                  Return to HR’s response
                </button>
              )}
            </>
          )}
        </section>
        <section aria-label="Leave estimate" className="lp-pass">
          <div className="lp-boarding">
            <span>
              <Plane aria-hidden="true" size={20} />
              {scenarios[shown]}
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
                  .filter((key) => key !== shown)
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
        {technical && (
          <div className="lp-investigation">
            <BalanceReplay
              scope={scope}
              key={[days, scope, shown, step].join("-")}
              handoff={
                "Alex · " +
                days +
                (days === 1 ? " day" : " days") +
                " (" +
                review.hours +
                " h) · " +
                scenarios[shown] +
                " · " +
                changes[scope].label +
                ". " +
                (decided
                  ? passes
                    ? "HR evidence supports this balance only."
                    : "The original update remains on hold."
                  : "HR has not made a recommendation.") +
                " Reviewers: " +
                plan.checks.map((c) => c.owner).join(", ") +
                "."
              }
            />
            <button type="button" className="lp-alt" onClick={closeQA}>
              Return to Alex’s trip
            </button>
          </div>
        )}
        {decided && (
          <section aria-labelledby="pilot-title" className="lp-pilot">
            <div>
              <p className="lp-overline">For the HR systems owner</p>
              <h2 id="pilot-title">Is a wider review worth funding?</h2>
              <p>
                For four weeks, have reviewers try the usual checklist and a
                review based on what changed. Use the same updates and alternate
                the order. Keep the current release approver.
              </p>
              <p>
                Count missed defects, needless holds and reviewer minutes. If
                the date test and checklist catch the same errors with fewer
                delays, keep them. A correct balance doesn’t test manager
                approvals.
              </p>
              <a
                className="lp-lesson"
                href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/hr.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                SafetyMP · Why a trip that fits can hide a faulty update{" "}
                <span className="sr-only">(opens a new tab)</span>
              </a>
            </div>
            <div>
              <PilotControls />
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
