import { useState } from "react";
import { cosineSimilarity } from "../../lib/analytics/skills-match";
import { deriveClockedIn } from "../../lib/attendance/punch-summary";
import { normalizeLocale } from "../../lib/i18n/locales";
import { requiredLeaveSource } from "../../lib/leave/decision-source.generated";
import { admitsPartnerArtifact } from "../../lib/payroll/export-binding.generated";
import { admitFilingAmount } from "../../lib/payroll/filing-currency.generated";
import { permitsPayRun } from "../../lib/payroll/period-close.generated";
import { changes, reviewPaths } from "../../lib/qa/change-review";
import { features, type Feature } from "../../src/lib/navigation/feature-map";
import { SourceLink } from "./source-link";

const areas = [...new Set(features.map((f) => f.area))];
const entries = features.flatMap((f) => f.entries);
const pageCount = entries.filter((p) => p.endsWith("page.tsx")).length;

const exercises: Record<
  string,
  { label: string; options: string[]; run: (index: number) => string }
> = {
  review: {
    label: "reviewPaths · suggested reviewers",
    options: ["Balance only", "Add approval", "Add payroll instead"],
    run: (i) =>
      reviewPaths([changes.statement, changes.leave, changes.combined][i].paths)
        .checks.map((c) => c.owner)
        .join(" → "),
  },
  punch: {
    label: "deriveClockedIn · latest punch",
    options: ["Clock in", "Clock out"],
    run: (i) =>
      deriveClockedIn([
        {
          kind: i === 0 ? "CLOCK_IN" : "CLOCK_OUT",
          occurredAt: "2026-12-10T12:00:00Z",
        },
      ])
        ? "On shift"
        : "Off shift",
  },
  leave: {
    label: "Manager rule · try a denial",
    options: ["Pending request", "Already approved"],
    run: (i) =>
      requiredLeaveSource.DENIED === (i === 0 ? "PENDING" : "APPROVED")
        ? "Denial allowed by status"
        : "Blocked · decision already final",
  },
  calendar: {
    label: "normalizeLocale · language preference",
    options: ["fr", "es-MX", "Unknown xx-YY"],
    run: (i) => normalizeLocale(["fr", "es-MX", "xx-YY"][i]),
  },
  skills: {
    label: "cosineSimilarity · compare with [1, 0]",
    options: ["[1, 0]", "[1, 1]", "[0, 1]"],
    run: (i) =>
      "Similarity " +
      cosineSimilarity(
        [1, 0],
        [
          [1, 0],
          [1, 1],
          [0, 1],
        ][i],
      ).toFixed(3),
  },
  close: {
    label: "permitsPayRun · period state",
    options: ["Open", "Computed", "Locked", "Artifact created"],
    run: (i) =>
      permitsPayRun[
        (["OPEN", "COMPUTED", "LOCKED", "ARTIFACT_GENERATED"] as const)[i]
      ]
        ? "State allows a pay run"
        : "State blocks a pay run",
  },
  filing: {
    label: "admitFilingAmount · known USD period",
    options: ["USD amount", "No currency", "GBP amount"],
    run: (i) =>
      admitFilingAmount.known[
        (["matching", "missing", "different"] as const)[i]
      ]
        ? "Currency accepted"
        : "Currency rejected",
  },
  binding: {
    label: "admitsPartnerArtifact · reserved November digest A",
    options: ["November · A", "November · B", "December · A"],
    run: (i) =>
      admitsPartnerArtifact(
        "Nov",
        "A",
        "job",
        "Nov",
        i === 2 ? "Dec" : "Nov",
        i === 1 ? "B" : "A",
        "job",
      )
        ? "Binding matches"
        : "Binding rejected",
  },
};

function Links({ paths }: { paths: string[] }) {
  return (
    <ul>
      {paths.map((path) => (
        <li key={path}>
          <SourceLink path={path}>{path}</SourceLink>
        </li>
      ))}
    </ul>
  );
}

function FeatureDetail({ feature }: { feature: Feature }) {
  const [input, setInput] = useState(0);
  const example = exercises[feature.id];
  return (
    <div className="hr-detail">
      <div>
        <p className="hr-runtime">{feature.runtime}</p>
        <h3>{feature.title}</h3>
        <p>{feature.summary}</p>
        {example && (
          <div className="hr-probe">
            <b>Runs here · {example.label}</b>
            <div>
              {example.options.map((option, i) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={input === i}
                  onClick={() => setInput(i)}
                >
                  {option}
                </button>
              ))}
            </div>
            <output>{example.run(input)}</output>
          </div>
        )}
        <h4>What to verify</h4>
        <p>{feature.check}</p>
      </div>
      <div className="hr-files">
        <h4>Implementation</h4>
        <Links paths={feature.code} />
        <h4>Tests and checks</h4>
        <Links paths={feature.verification} />
        {feature.entries.length > 0 && (
          <details>
            <summary>Pages and API handlers ({feature.entries.length})</summary>
            <Links paths={feature.entries} />
          </details>
        )}
      </div>
    </div>
  );
}

export function FeatureExplorer({ initial }: { initial?: string }) {
  const [feature, setFeature] = useState(
    features.find((f) => f.id === initial) ?? features[0],
  );
  const group = features.filter((f) => f.area === feature.area);
  const current = features.indexOf(feature);
  return (
    <section className="hr-explorer" aria-label="HR ERP feature explorer">
      <p>
        <SourceLink /> · {areas.length} areas · {features.length} features ·{" "}
        {pageCount} pages · {entries.length - pageCount} API handlers
      </p>
      <p>
        Only examples marked <b>Runs here</b> execute shared rules on synthetic
        inputs. Explore the rest in source. No services, tests or jobs start
        here.
      </p>
      <div className="hr-picker">
        <label>
          System area
          <select
            value={feature.area}
            onChange={(e) =>
              setFeature(features.find((f) => f.area === e.target.value)!)
            }
          >
            {areas.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </label>
        <label>
          Feature
          <select
            aria-label="Feature"
            value={feature.id}
            onChange={(e) =>
              setFeature(features.find((f) => f.id === e.target.value)!)
            }
          >
            {group.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setFeature(features[(current + 1) % features.length])}
        >
          Next feature <span aria-hidden="true">→</span>
        </button>
      </div>
      <span className="sr-only" role="status">
        {feature.area} · {feature.title}
      </span>
      <FeatureDetail key={feature.id} feature={feature} />
    </section>
  );
}
