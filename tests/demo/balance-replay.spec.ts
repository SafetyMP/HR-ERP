import { expect, test } from "@playwright/test";

test.use({ acceptDownloads: false });
test.beforeEach(async ({ page }) => {
  page.on("download", () => {
    throw new Error("This exercise must remain in the browser.");
  });
});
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
    await desk.getByRole("button", { name: "Request trace A" }).click();
    const trace = desk.locator(".qa-trace");
    await expect(trace).toContainText("11:59:59.999 UTC");
    await expect(trace).toContainText("Hold for correction");
    await expect(trace).toContainText("09:00 and 12:00");
    await desk.getByRole("button", { name: "Request trace B" }).click();
    await expect(trace).toContainText("Source check passes");
    await history.selectOption("zero");
    await expect(cards.nth(1)).toContainText("No statement");
    await expect(cards.nth(2)).toContainText("Hold for QA");
    await expect(trace).toHaveCount(0);
    await desk.getByRole("button", { name: "Request trace C" }).click();
    await expect(trace).toContainText("invented a zero");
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
