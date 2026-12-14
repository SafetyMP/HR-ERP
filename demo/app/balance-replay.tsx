import { useState, useRef } from "react";
import type { BalanceRead } from "../../lib/qa/pto-release-check";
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

export function BalanceReplay({ handoff }: { handoff?: string }) {
  const [selected, setSelected] = useState<Candidate | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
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

  return (
    <section
      id="balance-replay"
      className="pto-replay"
      aria-labelledby="replay-heading"
    >
      <p className="case-kicker">Technical review · Simulated builds</p>
      <h2 id="replay-heading" tabIndex={-1}>
        Which statement did the portal use?
      </h2>
      {handoff && <p className="qa-handoff">{handoff}</p>}
      <p>
        {handoff
          ? "Run a separate test before trusting the fix. The portal only shows hours and a date."
          : "The portal shows only hours and a date."}{" "}
        Move the clock across noon, then ask QA for a trace to see the exact
        record each build selected.
      </p>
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
                {row.asOfDate.toISOString().slice(0, 16).replace("T", " ")} ·{" "}
                {row.hours} h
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
      <p className="qa-limit">
        A real review needs a trace from the service. These examples leave
        employee records and release decisions unchanged.
      </p>
    </section>
  );
}
