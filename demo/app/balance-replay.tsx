import { useState, useRef } from "react";
import type { changes } from "../../lib/qa/change-review";
import type { BalanceRead } from "../../lib/qa/pto-release-check";
import { ProductWorkflows } from "./product-workflows";
import { FeatureExplorer } from "./feature-explorer";
import { SourceLink } from "./source-link";
import { builds, noon, tracePto, samples } from "./pto-replay";

const findings = {
  "wrong-hours": [
    "Hold for QA",
    "The hours differ. A missing statement cannot support even a zero balance.",
  ],
  "wrong-day": [
    "Hold for QA",
    "The hours match, but the statement date is wrong. Check the read cutoff.",
  ],
  "trace-required": [
    "Request a trace",
    "Two rows share these hours and this day. Ask QA for the selected timestamp before attributing the result.",
  ],
  match: [
    "Fields match",
    "This reading agrees with the packet. Other release checks still apply.",
  ],
};
function describe(read: BalanceRead) {
  if (read.balanceHours === null) return "No statement";
  return read.balanceHours + " h · " + (read.balanceAsOfDate ?? "No date");
}
const candidates = Object.keys(builds) as (keyof typeof builds)[];

type Candidate = keyof typeof builds;

function stamp(time: Date | null) {
  return time
    ? "Dec " +
        time.getUTCDate() +
        " at " +
        time.toISOString().slice(11, 16) +
        " UTC"
    : "No statement";
}

export function BalanceReplay({
  handoff,
  scope,
}: {
  handoff?: string;
  scope?: keyof typeof changes;
}) {
  type View = "replay" | "features" | "tasks" | "proposal";
  const [view, setView] = useState<View>("replay");
  const [initial, setInitial] = useState<string>();
  const [selected, setSelected] = useState<Candidate | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const source = useRef<HTMLHeadingElement>(null);
  const [sample, setSample] = useState<keyof typeof samples>(
    handoff ? "twin" : "date",
  );
  const [offset, setOffset] = useState(-1);
  const { rows } = samples[sample];
  const cutoff = new Date(noon.getTime() + offset);
  const checks = candidates.map((build) => {
    const trace = tracePto(rows, cutoff, build);
    return { build, ...trace.finding, selectedTime: trace.selected };
  });
  const trace = checks.find((check) => check.build === selected);
  const effective =
    rows
      .filter((row) => row.asOfDate <= cutoff)
      .sort((a, b) => b.asOfDate.getTime() - a.asOfDate.getTime())[0]
      ?.asOfDate ?? null;
  const matches =
    trace &&
    trace.selectedTime?.getTime() === effective?.getTime() &&
    (trace.result === "trace-required" || trace.result === "match");
  function inspect(build: Candidate) {
    setSelected(build);
    requestAnimationFrame(() => result.current?.focus());
  }

  function switchView(next: View, moduleId?: string) {
    setInitial(moduleId);
    setView(next);
    requestAnimationFrame(() => {
      const title = document.getElementById("replay-heading");
      title?.focus({ preventScroll: true });
      title?.scrollIntoView({ block: "start" });
    });
  }

  return (
    <section
      id="balance-replay"
      className="pto-replay"
      aria-labelledby="replay-heading"
    >
      <div className="hr-switch">
        <p className="case-kicker">Technical review</p>
        <div className="hr-actions">
          {view !== "replay" && (
            <button
              type="button"
              className="statement-secondary"
              onClick={() => switchView("replay")}
            >
              Back to balance replay
            </button>
          )}
          {view !== "tasks" && (
            <button
              type="button"
              className="statement-secondary"
              onClick={() => switchView("tasks")}
            >
              Find a workspace task
            </button>
          )}
          {view !== "proposal" && (
            <button
              type="button"
              className="statement-secondary"
              onClick={() => switchView("proposal")}
            >
              Try AI proposal review
            </button>
          )}
          {view !== "features" && (
            <button
              type="button"
              className="statement-secondary"
              onClick={() => switchView("features")}
            >
              Explore all features
            </button>
          )}
        </div>
      </div>
      <h2 id="replay-heading" tabIndex={-1}>
        {
          {
            replay: "Which statement did the portal use?",
            features: "Explore HR ERP",
            tasks: "Find a workspace task",
            proposal: "Can this proposal advance?",
          }[view]
        }
      </h2>
      {view === "tasks" || view === "proposal" ? (
        <ProductWorkflows
          mode={view}
          review={() => switchView("proposal")}
          inspect={(id) => switchView("features", id)}
        />
      ) : view === "features" ? (
        <FeatureExplorer initial={initial} />
      ) : (
        <>
          {handoff && <p className="qa-handoff">{handoff}</p>}
          <p>
            {handoff
              ? "Run a separate test before trusting the fix. The portal only shows hours and a date."
              : "The portal shows only hours and a date."}{" "}
            Move the clock across noon, then ask QA for a trace to see the exact
            record each build selected.
          </p>
          <button
            className="qa-jump"
            type="button"
            onClick={() => {
              source.current?.focus({ preventScroll: true });
              source.current?.scrollIntoView({ block: "start" });
            }}
          >
            Source code and tests <span aria-hidden="true">↓</span>
          </button>
          <div className="pto-inputs">
            <label>
              Statement history
              <select
                value={sample}
                onChange={(event) => {
                  setSelected(null);
                  setSample(event.target.value as keyof typeof samples);
                }}
              >
                {Object.entries(samples).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Read time · Dec 10 UTC
              <select
                value={offset}
                onChange={(event) => {
                  setSelected(null);
                  setOffset(Number(event.target.value));
                }}
              >
                <option value={-1}>11:59:59.999 · Before noon</option>
                <option value={0}>12:00:00.000 · At noon</option>
                <option value={1}>12:00:00.001 · After noon</option>
              </select>
            </label>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className="pto-source">
              <div>
                <b>Effective times · UTC</b>
                {rows.map((row) => (
                  <p key={row.asOfDate.getTime()}>
                    {row.asOfDate.toISOString().slice(0, 16).replace("T", " ")}{" "}
                    · {row.hours} h
                  </p>
                ))}
              </div>
              <div>
                <b>Expected at this read</b>
                <p>{describe(checks[0].expected)}</p>
              </div>
            </div>
            <div className="pto-builds">
              {checks.map((check) => (
                <article key={check.build} data-result={check.result}>
                  <h3>Build {check.build}</h3>
                  <p>{builds[check.build]}</p>
                  <strong>{describe(check.observed)}</strong>
                  <p>
                    <b>{findings[check.result][0]}</b>
                  </p>
                  <p>{findings[check.result][1]}</p>
                  <button
                    className="statement-secondary"
                    type="button"
                    aria-pressed={selected === check.build}
                    onClick={() => inspect(check.build)}
                  >
                    Request trace {check.build}
                  </button>
                </article>
              ))}
            </div>
          </div>
          {trace && (
            <section
              className="qa-trace"
              aria-labelledby="qa-result"
              data-match={matches}
            >
              <p className="case-kicker">QA · Simulated selection trace</p>
              <h3 id="qa-result" ref={result} tabIndex={-1}>
                Build {trace.build} ·{" "}
                {matches ? "Source check passes" : "Hold for correction"}
              </h3>
              <dl>
                <div>
                  <dt>Read time</dt>
                  <dd>{cutoff.toISOString().slice(11, 23)} UTC</dd>
                </div>
                <div>
                  <dt>Selected by the build</dt>
                  <dd>{stamp(trace.selectedTime)}</dd>
                </div>
                <div>
                  <dt>Effective at that instant</dt>
                  <dd>{stamp(effective)}</dd>
                </div>
              </dl>
              <p>
                {trace.possibleTimes.length > 1
                  ? "The visible fields fit both " +
                    trace.possibleTimes
                      .map((time) => time.slice(11, 16))
                      .sort()
                      .join(" and ") +
                    ". Only the trace distinguishes them. "
                  : ""}
                {matches
                  ? effective
                    ? "The selected row was in effect. This one test cannot clear other changes."
                    : "The portal correctly reported no balance. It cannot infer zero hours."
                  : trace.selectedTime === null
                    ? "The portal invented a zero without a current statement."
                    : "The portal used a future statement. Ask engineering to enforce the read time and retest."}
              </p>
              <p>
                {matches
                  ? "Next owner · Release reviewer. Check outstanding evidence before shipping."
                  : "Next owner · Engineering. Keep this build on hold."}
              </p>
              {offset !== 0 ? (
                <button
                  className="statement-secondary"
                  onClick={() => {
                    setOffset(0);
                    inspect(trace.build);
                  }}
                >
                  Retest this build at noon
                </button>
              ) : (
                <button
                  className="statement-secondary"
                  onClick={() => {
                    setOffset(-1);
                    inspect(trace.build);
                  }}
                >
                  Retest just before noon
                </button>
              )}
            </section>
          )}
          <section className="qa-code" aria-labelledby="qa-code-title">
            <div>
              <h3 id="qa-code-title" ref={source} tabIndex={-1}>
                PTO read path
              </h3>
              <SourceLink />
            </div>
            <p className="qa-wire">
              {trace ? (
                <>
                  Build {trace.build} · {cutoff.toISOString().slice(11, 23)} UTC
                  <span>
                    balanceHours = {String(trace.observed.balanceHours)}
                  </span>
                  <span>
                    balanceAsOfDate = {trace.observed.balanceAsOfDate ?? "null"}
                  </span>
                  <strong>Field check · {trace.result}</strong>
                </>
              ) : (
                "Request a build trace to see the fields returned for this read."
              )}
            </p>
            <ol>
              <li>
                <h4>01 · Browser simulation</h4>
                <p>
                  <SourceLink path="demo/app/pto-replay.ts">
                    tracePto
                  </SourceLink>{" "}
                  {trace?.build === "A"
                    ? "uses the latest row even if it’s in the future."
                    : trace?.build === "C"
                      ? "turns a missing row into zero hours."
                      : "models the builds in memory. Build B uses the newest eligible row."}{" "}
                  <SourceLink path="lib/qa/pto-release-check.ts">
                    checkPtoRead
                  </SourceLink>{" "}
                  {trace?.result === "trace-required"
                    ? "finds two matching rows. The trace selects " +
                      stamp(trace.selectedTime) +
                      (matches ? ", the effective row." : ", a future row.")
                    : "compares hours and the UTC date against the eligible row."}
                </p>
              </li>
              <li>
                <h4>02 · Application query</h4>
                <p>
                  <SourceLink path="lib/pto/get-pto-summary.ts">
                    getPtoSummary
                  </SourceLink>{" "}
                  filters one employee’s rows with{" "}
                  <SourceLink path="lib/pto/effective-statement.ts">
                    effectiveStatementBound
                  </SourceLink>{" "}
                  and orders by date, then ID, both descending. The{" "}
                  <SourceLink path="formal/PtoStatement.lean">
                    Lean rule
                  </SourceLink>{" "}
                  includes equality.
                </p>
                <code>asOfDate ≤ {cutoff.toISOString()}</code>
              </li>
              <li>
                <h4>03 · Regression test</h4>
                <p>
                  <SourceLink path="tests/unit/pto-summary-effective.test.ts">
                    pto-summary-effective.test.ts
                  </SourceLink>{" "}
                  compares the service with build B at noon and 1 ms either
                  side. It mocks Prisma. This browser never queries a database
                  or changes employee records.
                </p>
              </li>
            </ol>
            {scope && scope !== "statement" && (
              <p className="qa-related">
                <b>Outside this balance check</b>
                {" · "}
                {scope === "leave" ? (
                  <>
                    <SourceLink path="lib/leave/manager-team-time-off-service.ts">
                      patchManagerTeamTimeOffDecision
                    </SourceLink>
                    {" · "}
                    <SourceLink path="tests/integration/workflows/manager-leave-decision.integration.test.ts">
                      Competing submissions test
                    </SourceLink>
                  </>
                ) : (
                  <>
                    <SourceLink path="lib/payroll/run-payroll.ts">
                      runPayroll
                    </SourceLink>
                    {" · "}
                    <SourceLink path="tests/unit/payroll/run-payroll-helpers.test.ts">
                      Pay run inputs test
                    </SourceLink>
                    {scope === "combined" && (
                      <>
                        {" · "}
                        <SourceLink path="packages/payroll-calc/src/compute.ts">
                          computePayroll
                        </SourceLink>
                        {" · "}
                        <SourceLink path="packages/payroll-calc/src/payroll-calc.test.ts">
                          Calculation tests
                        </SourceLink>
                      </>
                    )}
                  </>
                )}
              </p>
            )}
          </section>
        </>
      )}
    </section>
  );
}
