import { test, expect } from "@playwright/test";

test.use({ acceptDownloads: false });
test.beforeEach(async ({ page }) => {
  page.on("download", () => {
    throw new Error("This exercise must remain in the browser.");
  });
});
const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
for (const width of [390, 1280]) {
  test("QA can replay a mixed change at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + "/#change-review");
    const region = page.locator("#change-review");
    const result = region.locator("[aria-live=polite]");
    await expect(result).toContainText("Hold the update");
    await region.getByLabel("Files in the update").selectOption("combined");
    const reading = region.getByLabel("Alex’s portal reading");
    await reading.selectOption("corrected");
    await expect(result).toContainText("3 checks to assign");
    await expect(result).toContainText("fields match");
    await reading.selectOption("twin");
    await expect(result).toContainText("Ask for a trace");
    await expect(region.getByRole("listitem")).toHaveCount(3);
    await region.getByText("Test and scope", { exact: true }).first().click();
    await region
      .getByRole("button", { name: "Ask QA for the selected time" })
      .click();
    await expect(region).toContainText("selected 12:00");
    await region.getByRole("button", { name: "Assign to QA" }).click();
    await expect(region).toContainText(
      "Awaiting assignment · Payroll reviewer, Calculation maintainer",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await region
      .getByRole("button", { name: "Assign to Payroll reviewer" })
      .click();
    await region
      .getByRole("button", { name: "Assign to Calculation maintainer" })
      .click();
    await expect(region).toContainText("Everyone has a check");
    await reading.selectOption("corrected");
    await expect(region).not.toContainText("selected 12:00");
    await expect(region).toContainText("Awaiting assignment · QA");
  });
}

test("People Operations can send the selected reading to QA", async ({
  page,
}) => {
  await page.goto(base + "/#statement-review");
  const desk = page.locator("#statement-review");
  await desk
    .getByLabel("QA packet", { exact: true })
    .selectOption("future-only");
  await desk.getByRole("button", { name: "Open the QA packet" }).click();
  await desk.getByRole("radio", { name: "Hold this balance check" }).check();
  await desk.getByRole("button", { name: "Check my recommendation" }).click();
  await desk
    .getByRole("link", { name: "Send this reading to the QA worksheet" })
    .click();
  await expect(page.locator("#change-review select").last()).toHaveValue(
    "unsupported",
  );
  await expect(
    page.locator("#change-review").locator("[aria-live=polite]"),
  ).toContainText("No statement");
});
