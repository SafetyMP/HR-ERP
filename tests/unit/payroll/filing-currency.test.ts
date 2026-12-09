import { describe, expect, it } from "vitest";
import { filingInstructionNet, filingTotal } from "@/lib/payroll/filing-currency";
import { buildUkFilingArtifact } from "@/lib/payroll/filing-artifact-uk";
import { buildUsFilingArtifact } from "@/lib/payroll/filing-artifact-us";

describe("filing money", () => {
  it("keeps the zero total for a period without instructions", () => {
    expect(filingTotal([])).toBe(0);
    expect(() => filingInstructionNet([])).toThrow("filing_requires_known_amounts_in_one_currency");
  });
  it("requires monetary amounts, a three-letter currency code and no crypto asset on each payout", () => {
    const line = { currencyCode: "GBP", cryptoAssetId: null, amountMinor: 0, lineType: "SALARY" };
    expect(filingInstructionNet([line])).toEqual({ currencyCode: "GBP", netPayMinor: 0 });
    for (const invalid of [{ currencyCode: null }, { currencyCode: "" }, { cryptoAssetId: "asset" }, { amountMinor: null }]) {
      expect(() => filingInstructionNet([line, { ...line, ...invalid }])).toThrow("filing_requires_known_amounts_in_one_currency");
    }
  });
  it("checks both standalone filing builders before either can hash a mixed total", () => {
    const rows = ["USD", "GBP"].map((currencyCode, i) => ({
      employeeId: "e"+i, paymentInstructionId: "pi"+i, inputsFingerprintSha256: null, currencyCode, netPayMinor: 100,
    }));
    const period = { payrollPeriodId: "p1", startDate: "2026-01-01", endDate: "2026-01-15", instructions: rows, openExceptionCount: 0 };
    expect(() => buildUsFilingArtifact({ ...period, policyReleaseId: "test" })).toThrow("filing_requires_known_amounts_in_one_currency");
    expect(() => buildUkFilingArtifact(period)).toThrow("filing_requires_known_amounts_in_one_currency");
  });
  it("requires safe minor-unit totals", () => {
    const amount = { currencyCode: "USD", netPayMinor: Number.MAX_SAFE_INTEGER };
    expect(() => filingTotal([amount, { ...amount, netPayMinor: 1 }])).toThrow("filing_total_out_of_range");
  });
});
