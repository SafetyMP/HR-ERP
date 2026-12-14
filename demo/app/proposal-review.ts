import { GovernanceViolation } from "../../lib/governance/errors";
import { assertValidProposalTransition } from "../../lib/governance/hitl";
import { roleHasPermission, type Role } from "../../lib/security/permissions";

export type Status = Parameters<typeof assertValidProposalTransition>[0];
export const actions = {
  submit: ["Send for review", "governance:ai_propose", "AWAITING_REVIEW"],
  approve: ["Approve proposal", "governance:ai_approve", "APPROVED"],
  reject: ["Reject proposal", "governance:ai_approve", "REJECTED"],
  execute: ["Simulate execution", "governance:ai_execute", "EXECUTED"],
} as const;

export type Action = keyof typeof actions;

const outcomes: Record<Status, string> = {
  PROPOSED: "A manager can send this proposal to a reviewer.",
  AWAITING_REVIEW: "HR can review the explanation and approve or reject.",
  APPROVED:
    "Approved for a separate execution check. The application stage stays unchanged.",
  REJECTED: "Rejection is final. A revised proposal would need a fresh review.",
  EXECUTED:
    "Execution simulated once. No employment action or hiring stage changed.",
};

// Model one isolated proposal. Only the server can authorize and persist an action.
export function attempt(status: Status, actor: Role, action: Action) {
  const [, permission, target] = actions[action];
  if (!roleHasPermission(actor, permission)) {
    return {
      status,
      result: "Role blocked",
      detail: actor + " lacks " + permission + ". Try an HR administrator.",
    };
  }
  try {
    assertValidProposalTransition(status, target);
  } catch (error) {
    if (!(error instanceof GovernanceViolation)) throw error;
    return {
      status,
      result: "Transition blocked",
      detail: status + " → " + target + " is invalid. " + outcomes[status],
    };
  }
  return {
    status: target,
    result: "Allowed in this simulation",
    detail: outcomes[target],
  };
}
