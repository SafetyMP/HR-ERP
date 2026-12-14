import { expect, it } from "vitest";
import { leavePlan } from "../../lib/qa/leave-plan";

it("only days ten and eleven make an uncovered trip look covered", () => {
  const exposed = [];
  for (let day = 1; day <= 12; day++) {
    const plan = leavePlan("statement", "early", day);
    expect(plan.overstatement).toBe(16);
    if (plan.portalRemaining >= 0 && plan.actualRemaining < 0)
      exposed.push(day);
    const fixed = leavePlan("statement", "corrected", day);
    expect(fixed.portalRemaining).toBe(plan.actualRemaining);
    expect(fixed.finding.result).toBe("match");
    const hidden = leavePlan("statement", "hidden", day);
    expect(hidden.portalRemaining).toBe(plan.actualRemaining);
    expect(hidden.finding.result).toBe("wrong-day");
  }
  expect(exposed).toEqual([10, 11]);
});

it.each([0, 13, 1.5, NaN, Infinity])(
  "rejects unsupported length %s",
  (days) => {
    expect(() => leavePlan("statement", "early", days)).toThrow(/whole days/);
  },
);
