import fc from "fast-check";
import { expect, it } from "vitest";

import { buildPeriodDetailCsv } from "@/lib/payroll/export-period-detail-csv";

// Read a single CSV record, respecting embedded separators and doubled quotes.
// A missing quote or an extra record must fail instead of dropping trailing input.
function decodeRecord(csv: string): string[] {
  const record = csv.slice(csv.indexOf("\n") + 1) + ",";
  const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*)),/gy;
  const result: string[] = [];
  while (cell.lastIndex < record.length) {
    const match = cell.exec(record);
    if (!match) throw new Error("Malformed or unexpected payroll CSV record");
    const [, quoted, plain] = match;
    result.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
  }
  return result;
}

it("retains six cells and numeric amounts across generated payroll text boundaries", () => {
  const risky = ["", " ", "\u00a0", "\u3000"].flatMap((space) =>
    ["=", "+", "-", "@", "＝", "＋", "－", "＠"].map((marker) => space + marker),
  );
  risky.push("\r", "\n", "\t");
  const ordinary = ["", "sample-", "x=", "'"];
  for (const prefix of [...risky, ...ordinary]) {
    for (const suffix of ["", ",next", '"quoted"', "\r\nsecond line"]) {
      const text = (label: string) => prefix + label + suffix;
      for (const amountMinor of [-125, 0, 125]) {
        const row = {
          employeeName: text("name"),
          employeeId: text("id"),
          lineType: text("type"),
          currencyCode: text("currency"),
          inputsFingerprintSha256: text("digest"),
          amountMinor,
        };
        const marker = risky.includes(prefix) ? "'" : "";
        const output = buildPeriodDetailCsv([row]);
        expect(decodeRecord(output)).toEqual([
          marker + row.employeeName,
          marker + row.employeeId,
          marker + row.lineType,
          String(amountMinor),
          marker + row.currencyCode,
          marker + row.inputsFingerprintSha256,
        ]);
        expect(output).toContain(`,${amountMinor},`);
      }
    }
  }
});

it("round trips independently generated text columns without changing the amount", () => {
  const marker = fc.constantFrom("=", "-", "+", "@", "＝", "－", "＋", "＠");
  const separator = fc.constantFrom(",", '"', "\t", "\r", "\n", " ", "\u00a0");
  const text = fc.string({
    unit: fc.oneof(marker, separator, fc.string({ unit: "binary", minLength: 1, maxLength: 1 })),
    maxLength: 64,
  });
  const row = fc.record({
    employeeName: text,
    employeeId: text,
    lineType: text,
    currencyCode: text,
    inputsFingerprintSha256: fc.option(text, { nil: null }),
    amountMinor: fc.integer(),
  });
  const expectedText = (value: string) => {
    const control = ["\t", "\r", "\n"].includes(value.charAt(0));
    const formula = ["=", "-", "+", "@", "＝", "－", "＋", "＠"].includes(value.trimStart().charAt(0));
    return control || formula ? "'" + value : value;
  };
  fc.assert(
    fc.property(row, (input) => {
      const output = buildPeriodDetailCsv([input]);
      expect(decodeRecord(output)).toEqual([
        expectedText(input.employeeName),
        expectedText(input.employeeId),
        expectedText(input.lineType),
        String(input.amountMinor),
        expectedText(input.currencyCode),
        expectedText(input.inputsFingerprintSha256 ?? ""),
      ]);
      expect(output).toContain(`,${input.amountMinor},`);
    }),
    { seed: 20261213, numRuns: 512, endOnFailure: false },
  );
});
