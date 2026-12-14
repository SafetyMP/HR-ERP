import { reviewExample, type changes } from "./change-review";

export const scenarios = {
  early: "Agent update",
  corrected: "Corrected lookup",
  hidden: "Equal hours, different dates",
} as const;

// This is a planning estimate against one snapshot, never a leave decision.
export function leavePlan(
  change: keyof typeof changes,
  reading: keyof typeof scenarios,
  days: number,
) {
  if (!Number.isInteger(days) || days < 1 || days > 12)
    throw new Error("Select 1 to 12 whole days.");
  const review = reviewExample(change, reading);
  const { expected, observed } = review.finding;
  if (expected.balanceHours === null || observed.balanceHours === null)
    throw new Error("This exercise requires two known balances.");
  const hours = days * 8;
  return {
    ...review,
    format: "synthetic-leave-plan-v1",
    days,
    hours,
    portalRemaining: observed.balanceHours - hours,
    actualRemaining: expected.balanceHours - hours,
    overstatement: observed.balanceHours - expected.balanceHours,
    scope:
      "Synthetic planning estimate only. No leave request or release approval.",
  };
}
