import Link from "next/link";
import { features } from "@/lib/navigation/feature-map";

const tools = [
  {
    label: "Examples · sample data and UI prototypes",
    note: "The wizard uses temporary state. Jurisdiction fields demonstrate a catalog lookup. The charts and hierarchy use examples.",
    pages: [
      ["/examples/jurisdiction", "Jurisdiction fields"],
      ["/examples/onboarding", "Onboarding wizard"],
      ["/examples/org", "Organization tree"],
      ["/examples/reporting", "Compensation report"],
    ],
  },
  {
    label: "Analytics · demo tenant required",
    note: "These views read seeded data when analytics demo mode is configured. Stored churn scores do not run a new prediction.",
    pages: [
      ["/demo/capabilities", "Capability hub"],
      ["/analytics/benchmarks", "Benchmarks"],
      ["/analytics/churn", "Churn scores"],
      ["/analytics/skills", "Skills match"],
    ],
  },
  {
    label: "Global operations · database demo",
    note: "Use a disposable local database only. Opening any of these pages seeds or refreshes demo records.",
    pages: [
      ["/global-l10n/profile", "Names and profiles"],
      ["/global-l10n/scheduling", "Schedule overlap"],
      ["/global-l10n/payroll/splits", "Currency splits"],
      ["/global-l10n/planning/sprint", "Sprint capacity"],
    ],
  },
  {
    label: "QA lab · fixture viewer",
    note: "Inspect a scenario ID passed through the URL. This page does not run the test suite.",
    pages: [["/qa-lab?scenarioId=sample", "QA lab"]],
  },
];
const linkStyle =
  "inline-flex py-2 items-center min-h-11 font-medium underline underline-offset-4 text-primary";
const areas = [...new Set(features.map((f) => f.area))];

/** Keep development tools and source links off the production home page. */
export function HomeDevFooter() {
  if (process.env.NODE_ENV === "production") return null;
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-5xl px-5 py-6 sm:px-8 text-sm">
        <h2 className="text-lg font-semibold">Developer tools</h2>
        <p className="mt-1 text-muted-foreground">
          Development only. Use synthetic data. Opening a tool keeps the current
          session.
        </p>
        <div className="grid gap-4 my-5 md:grid-cols-2">
          {tools.map((tool) => (
            <section className="rounded-xl border p-4" key={tool.label}>
              <h3 className="font-semibold">{tool.label}</h3>
              <p className="text-muted-foreground mt-1">{tool.note}</p>
              <div className="flex flex-wrap gap-x-5 mt-1">
                {tool.pages.map(([href, name]) => (
                  <Link
                    key={href}
                    prefetch={false}
                    href={href}
                    className={linkStyle}
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer font-semibold">
            Services, review tools and work in progress
          </summary>
          <p className="py-3 text-muted-foreground">
            Inspect the implementation and its checks on GitHub. Runtime labels
            describe requirements. Gated previews are off in production by
            default. Scaffolds provide partial contracts. No jobs or endpoints
            run here.
          </p>
          {areas.map((area) => (
            <details key={area} className="border-t">
              <summary className="cursor-pointer font-medium py-3">
                {area}
              </summary>
              {features
                .filter((f) => f.area === area)
                .map((f) => (
                  <article key={f.id} className="mb-4 rounded-lg bg-muted p-4">
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide">
                      {f.runtime}
                    </p>
                    <p className="mt-2">{f.summary}</p>
                    <p className="mt-2 text-muted-foreground">{f.check}</p>
                    <div className="flex flex-wrap gap-x-4">
                      {[
                        [f.code[0], "Implementation"],
                        [f.verification[0], "Related check"],
                      ].map(([path, label]) => (
                        <a
                          key={path}
                          href={
                            "https://github.com/SafetyMP/HR-ERP/blob/main/" +
                            path
                          }
                          className={linkStyle}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label + " · " + f.title}
                        >
                          {label}
                        </a>
                      ))}
                    </div>
                  </article>
                ))}
            </details>
          ))}
        </details>
      </div>
    </footer>
  );
}
