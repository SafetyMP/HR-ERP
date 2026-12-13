export type PeriodExportRow = {
  employeeName: string;
  employeeId: string;
  lineType: string;
  amountMinor: number;
  currencyCode: string;
  inputsFingerprintSha256?: string | null;
};

export function buildPeriodDetailCsv(rows: PeriodExportRow[]): string {
  const header =
    "employee_name,employee_id,line_type,amount_minor,currency_code,inputs_fingerprint_sha256";
  const lines = rows.map((r) =>
    [
      csvText(r.employeeName),
      csvText(r.employeeId),
      csvText(r.lineType),
      String(r.amountMinor),
      csvText(r.currencyCode),
      csvText(r.inputsFingerprintSha256 ?? ""),
    ].join(","),
  );
  return [header, ...lines].join("\n");
}

// CSV quoting alone does not stop spreadsheet programs from evaluating text.
// Keep negative amounts numeric by applying this only to text columns.
function csvText(value: string): string {
  const cell = /^\s*[=+@＝＋＠－-]|^[\r\n\t]/u.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}
