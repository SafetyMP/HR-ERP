import { describe, it, expect } from "vitest";
import { ROLES } from "../../lib/security/permissions";
import {
  actions,
  attempt,
  type Action,
  type Status,
} from "../../demo/app/proposal-review";
import { taskGuides } from "../../demo/app/product-workflows";
import { features } from "../../src/lib/navigation/feature-map";
import { navForRole } from "../../src/lib/navigation/role-nav";

const edges: Record<Status, Partial<Record<Action, Status>>> = {
  PROPOSED: { submit: "AWAITING_REVIEW", reject: "REJECTED" },
  AWAITING_REVIEW: { approve: "APPROVED", reject: "REJECTED" },
  APPROVED: { execute: "EXECUTED" },
  EXECUTED: {},
  REJECTED: {},
};
const permissions: Record<(typeof ROLES)[number], Action[]> = {
  employee: [],
  manager: ["submit"],
  hr_admin: ["submit", "approve", "reject", "execute"],
  payroll_admin: ["execute"],
  auditor_readonly: [],
};
describe("Proposal review simulation", () => {
  for (const role of ROLES)
    for (const current of Object.keys(edges) as Status[]) {
      it(role + " attempts from " + current, () => {
        for (const action of Object.keys(actions) as Action[]) {
          const actual = attempt(current, role, action);
          const permitted = permissions[role].includes(action);
          const next = edges[current][action];
          expect(actual.status).toBe(permitted && next ? next : current);
          expect(actual.result).toBe(
            !permitted
              ? "Role blocked"
              : next
                ? "Allowed in this simulation"
                : "Transition blocked",
          );
        }
      });
    }
});
it("connects every role task to one walkthrough and its application page", () => {
  const paths = (["employee", "manager", "hr"] as const).flatMap((role) =>
    navForRole(role).map((i) => i.href),
  );
  expect(Object.keys(taskGuides).sort()).toEqual(paths.sort());
  for (const path of paths) {
    expect(taskGuides[path].length).toBeGreaterThan(20);
    expect(
      features.filter((f) =>
        f.entries.includes("src/app" + path + "/page.tsx"),
      ),
    ).toHaveLength(1);
  }
});
