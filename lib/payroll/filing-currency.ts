import { ApiError } from "@/lib/api/v1/errors";
import { admitFilingAmount } from "./filing-currency.generated";

type FilingAmount = { netPayMinor: number | null; currencyCode: string | null };

function knownInCurrency(row: FilingAmount, expected: string | null): row is FilingAmount & { netPayMinor: number } {
  const known = Number.isSafeInteger(row.netPayMinor) ? "known" : "unknown";
  const unit = row.currencyCode;
  const relation = !unit || !/^[A-Z]{3}$/.test(unit) ? "missing"
    : unit === expected ? "matching" : "different";
  return admitFilingAmount[known][relation];
}

/** Filing v1 has one period total and no exchange-rate or currency-bucket fields. */
export function filingTotal(rows: readonly FilingAmount[]): number {
  const expected = rows[0]?.currencyCode ?? null;
  let total = BigInt(0);
  for (const row of rows) {
    if (!knownInCurrency(row, expected)) {
      throw new ApiError(409, { code: "conflict", message: "filing_requires_known_amounts_in_one_currency" });
    }
    total += BigInt(row.netPayMinor);
  }
  const result = Number(total);
  if (!Number.isSafeInteger(result)) {
    throw new ApiError(409, { code: "conflict", message: "filing_total_out_of_range" });
  }
  return result;
}

type PayoutLine = {
  currencyCode: string | null;
  cryptoAssetId: string | null;
  amountMinor: number | null;
  lineType: string;
};

export function filingInstructionNet(lines: readonly PayoutLine[]) {
  const currencyCode = lines[0]?.currencyCode;
  if (!currencyCode) {
    throw new ApiError(409, { code: "conflict", message: "filing_requires_known_amounts_in_one_currency" });
  }
  const netPayMinor = filingTotal(lines.map(line => {
    const deduction = line.lineType === "TAX_WITHHOLDING" || line.lineType === "PRE_TAX_DEDUCTION";
    const amount = line.amountMinor;
    return {
      currencyCode: line.cryptoAssetId == null ? line.currencyCode : null,
      netPayMinor: deduction && amount !== null ? -amount : amount,
    };
  }));
  return { netPayMinor, currencyCode };
}
