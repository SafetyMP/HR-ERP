import { statementBound } from "./pto-statement.generated";

/** DTO-neutral filter used with the authenticated employee scope. */
export function effectiveStatementBound(cutoff: Date) {
  return { [statementBound]: cutoff };
}

/** Synthetic readback helper, not an accrual calculation. Input is one employee's statements. */
export function latestEffectiveStatement<T extends { asOfDate: Date }>(
  statements: readonly T[],
  cutoff: Date,
): T | null {
  const { lte } = effectiveStatementBound(cutoff);
  return statements.reduce<T | null>((latest, statement) => {
    if (
      statement.asOfDate <= lte &&
      (!latest || statement.asOfDate > latest.asOfDate)
    )
      return statement;
    return latest;
  }, null);
}
