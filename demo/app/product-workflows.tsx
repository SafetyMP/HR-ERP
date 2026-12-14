import { useRef, useState } from "react";
import {
  roleLabel,
  searchNavigation,
  type AppRole,
} from "../../src/lib/navigation/role-nav";
import { features } from "../../src/lib/navigation/feature-map";
import { redactCandidateText } from "../../lib/recruiting/redact";
import type { Role } from "../../lib/security/permissions";
import { SourceLink } from "./source-link";
import { actions, attempt, type Action, type Status } from "./proposal-review";

export const taskGuides: Record<string, string> = {
  "/employee":
    "Compare the current day’s summaries. Task links stay available if a summary fails.",
  "/employee/paystub":
    "Inspect the latest statement and reconcile earnings with deductions and net pay.",
  "/employee/paystub/history":
    "Find a past period and compare the selected statement with the latest one.",
  "/employee/tax-documents":
    "Inspect the tax document list for the signed-in employee. A missing entry does not confirm a filing.",
  "/employee/time":
    "Read the most recent punch before clocking in or out. The new punch should change shift status.",
  "/employee/pto":
    "Check the effective balance, then request leave. A pending request still needs a manager decision.",
  "/employee/benefits":
    "Inspect current enrollment and check the coverage dates.",
  "/employee/benefits/election-change":
    "Request a change. HR reviews the request before any change to enrollment.",
  "/employee/benefits/life-events":
    "Report a qualifying event and check the new item in HR’s life events queue.",
  "/employee/performance/goals":
    "Review individual objectives for the current cycle and compare them with the manager view.",
  "/employee/performance/reviews":
    "Inspect your assigned review and distinguish the review status from individual goals.",
  "/employee/learning":
    "View assigned courses. Completing one should update your enrollment.",
  "/employee/profile":
    "Edit a permitted contact field. Reopen the profile to confirm the stored value.",
  "/employee/organization":
    "Follow the employee’s reporting line in the scoped organization view.",
  "/employee/hr-request":
    "Submit a synthetic question. HR should see the resulting case in the review queue.",
  "/employee/onboarding":
    "Inspect tasks assigned from the onboarding checklist and track completion.",
  "/employee/leaving":
    "Review exit tasks and check which steps remain outstanding.",
  "/manager/team-attendance":
    "Inspect attendance for the team. Compare an entry with the employee’s last punch.",
  "/manager/team-leave":
    "Find a pending request. A first decision should prevent a conflicting second decision.",
  "/manager/punch-corrections":
    "Request a correction. Check the updated punch only after HR approval.",
  "/manager/recruiting":
    "Open a requisition to inspect its applicants. Test a screening proposal separately before relying on any recommendation.",
  "/manager/team-performance":
    "Review team goals and individual reviews in the selected cycle.",
  "/hr/dashboard":
    "Compare pending counts with the corresponding review queues.",
  "/hr/review-queue":
    "Inspect an employee case or punch correction. Verify the effect of the review on the originating record.",
  "/hr/payroll-runs":
    "Inspect a pay period and its exceptions before locking. A generated filing artifact still needs partner handling.",
  "/hr/benefits/life-events":
    "Review the reported event. Check its recorded decision independently of coverage.",
  "/hr/benefits/election-change-requests":
    "Review a proposed enrollment change and verify the recorded outcome.",
  "/hr/onboarding-templates":
    "Inspect the new-hire checklist and compare template tasks with an assigned onboarding plan.",
};

function TaskFinder({
  review,
  inspect,
}: {
  review: () => void;
  inspect: (id: string) => void;
}) {
  const [role, setRole] = useState<AppRole>("manager");
  const [query, setQuery] = useState("offers");
  const [selected, setSelected] = useState("");
  const detail = useRef<HTMLDivElement>(null);
  function chooseTask(href: string) {
    setSelected(href);
    requestAnimationFrame(() => {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "nearest" });
    });
  }
  const matches = searchNavigation(role, query).flatMap((group) => group.items);
  const chosen = matches.find((item) => item.href === selected);
  const source = chosen && "src/app" + chosen.href + "/page.tsx";
  const feature = source && features.find((f) => f.entries.includes(source));
  function reset() {
    setRole("manager");
    setQuery("offers");
    setSelected("");
  }
  return (
    <section className="hr-explorer hr-work" aria-label="Workspace task finder">
      <p>
        Run the application’s menu search in this browser. Select a task for its
        expected outcome and source. No sign-in or live employee records.
      </p>
      <div className="hr-picker">
        <label>
          Workspace
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as AppRole);
              setSelected("");
              setQuery("");
            }}
          >
            {(["employee", "manager", "hr"] as const).map((r) => (
              <option key={r} value={r}>
                {roleLabel(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search tasks
          <input
            type="search"
            maxLength={75}
            placeholder="Try vacation, offers or close"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected("");
            }}
          />
        </label>
        <button onClick={reset}>Reset search</button>
      </div>
      <div className="hr-detail">
        <div>
          <p role="status">
            {matches.length
              ? matches.length +
                " matching " +
                (matches.length === 1 ? "task" : "tasks")
              : "No matching tasks. Clear the search or change workspace."}
          </p>
          <div className="hr-actions">
            {matches.map((item) => (
              <button
                key={item.href}
                aria-pressed={item.href === selected}
                onClick={() => chooseTask(item.href)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p>
            <SourceLink path="src/lib/navigation/role-nav.ts">
              Search implementation
            </SourceLink>{" "}
            ·{" "}
            <SourceLink path="tests/unit/navigation/role-nav.test.ts">
              Navigation tests
            </SourceLink>
          </p>
        </div>
        <div className="hr-files" ref={detail} tabIndex={-1} aria-live="polite">
          {chosen && source && feature ? (
            <>
              <h3>{chosen.label}</h3>
              <p>
                <code>{chosen.href}</code>
              </p>
              <p>{taskGuides[chosen.href]}</p>
              <p>
                <SourceLink path={source}>Page</SourceLink> ·{" "}
                <SourceLink path={feature.code[0]}>Related code</SourceLink> ·{" "}
                <SourceLink path={feature.verification[0]}>
                  Module check
                </SourceLink>
              </p>
              <div className="hr-actions">
                {chosen.href === "/manager/recruiting" && (
                  <button onClick={review}>Review a screening proposal</button>
                )}
                <button onClick={() => inspect(feature.id)}>
                  Inspect module checks
                </button>
              </div>
            </>
          ) : (
            <>
              <h3>Try three routes</h3>
              <p>
                Manager · search “offers” and select Recruiting to try a
                screening review.
              </p>
              <p>Employee · “vacation” finds Time off.</p>
              <p>HR operations · “close” finds Payroll runs.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const actors: Record<Role, string> = {
  employee: "Employee",
  manager: "Manager",
  hr_admin: "HR administrator",
  payroll_admin: "Payroll administrator",
  auditor_readonly: "Read-only auditor",
};
function ProposalReview() {
  const [actor, setActor] = useState<Role>("manager");
  const [status, setStatus] = useState<Status>("PROPOSED");
  const [history, setHistory] = useState<
    { attempt: string; result: string; detail: string }[]
  >([]);
  const last = history[0];
  function apply(action: Action) {
    const step = attempt(status, actor, action);
    setHistory(
      [
        {
          attempt: actors[actor] + " · " + actions[action][0],
          result: step.result,
          detail: step.detail,
        },
        ...history,
      ].slice(0, 5),
    );
    setStatus(step.status);
  }
  return (
    <section className="hr-explorer hr-work" aria-label="AI proposal simulator">
      <p>
        Test a synthetic hiring recommendation. Try approving as manager, then
        send it for HR review. No model, account changes or database writes.
      </p>
      <div className="hr-detail">
        <div>
          <p className="hr-runtime">Application 17 · HIRE proposal</p>
          <p>
            {redactCandidateText(
              "Work sample passed. Interview notes missing. Contact applicant@example.test.",
            )}
          </p>
          <label className="hr-actor">
            Act as
            <select
              value={actor}
              onChange={(e) => setActor(e.target.value as Role)}
            >
              {Object.entries(actors).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="hr-actions">
            {(Object.keys(actions) as Action[]).map((action) => (
              <button key={action} onClick={() => apply(action)}>
                {actions[action][0]}
              </button>
            ))}
          </div>
        </div>
        <div className="hr-files">
          <div role="status" aria-atomic="true">
            <p>
              Current proposal · <strong>{status}</strong>
            </p>
            <h3>{last?.result ?? "Who can act?"}</h3>
            {last && <p>{last.attempt}</p>}
            <p>
              {last?.detail ??
                "The role check runs first. A permitted action must also follow the proposal’s review sequence."}
            </p>
          </div>
          <button
            onClick={() => {
              setActor("manager");
              setStatus("PROPOSED");
              setHistory([]);
            }}
          >
            Reset proposal
          </button>
          <p>
            <SourceLink path="lib/security/permissions.ts">Roles</SourceLink> ·{" "}
            <SourceLink path="lib/governance/hitl.ts">Transitions</SourceLink> ·{" "}
            <SourceLink path="tests/unit/proposal-review.test.ts">
              Rule tests
            </SourceLink>
          </p>
          {history.length > 1 && (
            <details>
              <summary>Recent attempts ({history.length})</summary>
              <ol>
                {history.map((step, i) => (
                  <li key={i}>
                    {step.attempt} · {step.result}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      </div>
      <p>
        The{" "}
        <SourceLink path="lib/recruiting/redact.ts">
          redaction helper
        </SourceLink>{" "}
        masks the sample address. The browser checks a single role and the state
        graph. The{" "}
        <SourceLink path="lib/governance/high-stakes.ts">
          execution service
        </SourceLink>{" "}
        must also verify tenant, action type and prior execution. An approved
        proposal alone never changes the applicant’s stage.
      </p>
    </section>
  );
}

export function ProductWorkflows({
  mode,
  review,
  inspect,
}: {
  mode: "tasks" | "proposal";
  review: () => void;
  inspect: (id: string) => void;
}) {
  return (
    <>
      <div hidden={mode !== "tasks"}>
        <TaskFinder review={review} inspect={inspect} />
      </div>
      <div hidden={mode !== "proposal"}>
        <ProposalReview />
      </div>
    </>
  );
}
