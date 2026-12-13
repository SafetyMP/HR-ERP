import { describe, expect, it } from "vitest";

import { buildPeriodDetailCsv } from "@/lib/payroll/export-period-detail-csv";

describe("buildPeriodDetailCsv", () => {
  it("escapes commas in employee names", () => {
    const csv = buildPeriodDetailCsv([
      {
        employeeName: "Lee, Jordan",
        employeeId: "e1",
        lineType: "SALARY",
        amountMinor: 100_00,
        currencyCode: "USD",
      },
    ]);
    expect(csv).toContain('"Lee, Jordan"');
    expect(csv.split("\n")).toHaveLength(2);
  });
});

describe("payroll spreadsheet text", () => {
  const row = {
    employeeName: "Lee",
    employeeId: "e1",
    lineType: "ADJUSTMENT",
    amountMinor: -125,
    currencyCode: "USD",
  };

  it.each(["=", "+", "-", "@", "  =", "\t", "\r", "\n", "＝", "＋", "－", "＠"])(
    "marks an ambiguous leading %j as text before CSV quoting",
    (prefix) => {
      const employeeName = `${prefix}example, "Lee"`;
      expect(buildPeriodDetailCsv([{ ...row, employeeName }])).toContain(
        `\n"'${prefix}example, ""Lee""",e1,ADJUSTMENT,-125,USD,`,
      );
    },
  );

  it("protects all text columns while preserving ordinary names and signed amounts", () => {
    const csv = buildPeriodDetailCsv([{
      ...row,
      employeeName: "A\rB",
      employeeId: "+123",
      lineType: "=X",
      currencyCode: "@Y",
      inputsFingerprintSha256: "-Z",
    }]);
    expect(csv).toContain(`\n"A\rB",'+123,'=X,-125,'@Y,'-Z`);
    expect(buildPeriodDetailCsv([row])).toContain("\nLee,e1,ADJUSTMENT,-125,USD,");
  });
});
