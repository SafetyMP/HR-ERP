import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { checkPtoRead } from "../../lib/qa/pto-release-check";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
for (const width of [390, 1280]) {
  test(`QA compares dates, asks for evidence and reproduces a finding at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto(base + "/#balance-replay");
    const desk = page.locator("#balance-replay");
    await expect(desk.getByRole("heading", { level: 2 })).toBeInViewport();
    const cards = desk.getByRole("article");
    const history = desk.getByLabel("Statement history");
    const time = desk.getByLabel("Read time");
    await expect(cards.nth(0)).toContainText("Hold for QA");
    await expect(cards.nth(1)).toContainText("Fields match");
    await time.selectOption("0");
    await expect(cards.nth(0)).toContainText("Fields match");
    await history.selectOption("twin");
    await time.selectOption("-1");
    await expect(
      desk.getByText("Request a trace", { exact: true }),
    ).toHaveCount(3);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      desk.getByRole("button", { name: "Export case A · JSON" }).click(),
    ]);
    const packet = JSON.parse(await readFile(await download.path(), "utf8"));
    expect(packet.result).toBe("trace-required");
    expect(packet.cutoff).toBe("2026-12-10T11:59:59.999Z");
    const replay = checkPtoRead(
      packet.rows.map((row: { asOfDate: string; hours: number }) => ({
        ...row,
        asOfDate: new Date(row.asOfDate),
      })),
      new Date(packet.cutoff),
      packet.observed,
    );
    expect(packet).toMatchObject(replay);
    await history.selectOption("zero");
    await expect(cards.nth(1)).toContainText("No statement");
    await expect(cards.nth(2)).toContainText("Hold for QA");
    await time.selectOption("1");
    await expect(desk.getByText("Fields match", { exact: true })).toHaveCount(
      3,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
