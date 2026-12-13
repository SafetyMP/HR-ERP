import { useState } from "react";
import type { BalanceRead } from "../../lib/qa/pto-release-check";
import { builds, noon, replayPto, samples } from "./pto-replay";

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

export function BalanceReplay() {
  const [sample, setSample] = useState<keyof typeof samples>("date");
  const [offset, setOffset] = useState(-1);
  const { rows } = samples[sample];
  const cutoff = new Date(noon.getTime() + offset);
  const checks = candidates.map((build) => ({
    build,
    ...replayPto(rows, cutoff, build),
  }));

  function download(check: (typeof checks)[number]) {
    const packet = {
      format: "synthetic-pto-read-v1",
      cutoff,
      rows,
      candidate: builds[check.build],
      ...check,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(packet, null, 2) + "\n"], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "pto-" + sample + "-" + check.build + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section
      id="balance-replay"
      className="pto-replay"
      aria-labelledby="replay-heading"
    >
      <p className="case-kicker">QA lab · Synthetic builds</p>
      <h2 id="replay-heading" tabIndex={-1}>
        Can a correct number hide a bad read?
      </h2>
      <p>
        In the first example, Alex sees 72 hours either way. Compare the dates
        just before noon, then move the clock to noon. The portal reports hours
        and a date. It leaves out the exact time and statement ID.
      </p>
      <div className="pto-inputs">
        <label>
          Statement history
          <select
            value={sample}
            onChange={(event) =>
              setSample(event.target.value as keyof typeof samples)
            }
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
            onChange={(event) => setOffset(Number(event.target.value))}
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
                onClick={() => download(check)}
              >
                Export case {check.build} · JSON
              </button>
            </article>
          ))}
        </div>
      </div>
      <p>
        Share a single build’s example with QA. Each file contains just this
        synthetic history, read time, expected and observed fields, possible
        source times and finding. These are simulations. No employee data or
        release decisions are changed.
      </p>
    </section>
  );
}
