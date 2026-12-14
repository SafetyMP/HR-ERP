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

const repository = "https://github.com/SafetyMP/HR-ERP";
for (const width of [390, 1280]) {
  test(
    "Developer sources track the selected trace and affected services at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + "/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const code = page.getByRole("region", { name: "PTO read path" });
      await expect(code).toHaveCount(0);
      await button("Check the statement").click();
      await button("Hold for QA").click();
      await button("Technical review").click();
      await button("Request trace A").click();
      await button("Source code and tests").press("Enter");
      await expect(
        code.getByRole("heading", { name: "PTO read path" }),
      ).toBeFocused();
      await expect(code).toContainText("balanceHours = 72");
      await expect(code).toContainText("Field check · trace-required");
      await expect(code).toContainText("a future row");
      await expect(code).toContainText("asOfDate ≤ 2026-12-10T11:59:59.999Z");
      const sources = async () =>
        code
          .getByRole("link")
          .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
      const path = (file: string) => repository + "/blob/main/" + file;
      expect(await sources()).toEqual([
        repository,
        path("demo/app/pto-replay.ts"),
        path("lib/qa/pto-release-check.ts"),
        path("lib/pto/get-pto-summary.ts"),
        path("lib/pto/effective-statement.ts"),
        path("formal/PtoStatement.lean"),
        path("tests/unit/pto-summary-effective.test.ts"),
        path("lib/leave/manager-team-time-off-service.ts"),
        path(
          "tests/integration/workflows/manager-leave-decision.integration.test.ts",
        ),
      ]);
      await button("Retest this build at noon").click();
      await expect(code).toContainText("asOfDate ≤ 2026-12-10T12:00:00.000Z");
      await expect(code).toContainText("the effective row");
      await page.getByLabel("Statement history").selectOption("zero");
      await expect(code).not.toContainText("trace-required");
      await page.getByLabel("Read time").selectOption("-1");
      await button("Request trace C").click();
      await expect(code).toContainText("balanceHours = 0");
      await expect(code).toContainText("balanceAsOfDate = null");
      await expect(code).toContainText("wrong-hours");
      await page.getByLabel("What else changed?").selectOption("combined");
      await expect(code).not.toContainText("patchManagerTeamTimeOffDecision");
      expect(await sources()).toContain(
        path("packages/payroll-calc/src/compute.ts"),
      );
      expect(await sources()).toContain(path("lib/payroll/run-payroll.ts"));
      for (const link of await code.getByRole("link").all()) {
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", "noopener noreferrer");
        await expect(link).toHaveAccessibleName(/opens GitHub in a new tab/);
      }
      await page.getByLabel("What else changed?").selectOption("statement");
      await expect(code).not.toContainText("Outside this balance check");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Return to Alex’s trip").click();
      await expect(code).toHaveCount(0);
      await expect(page.getByLabel("What else changed?")).toHaveValue(
        "statement",
      );
    },
  );
}

test("Bookmarked technical views link to current source and matching tests", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [panel, file] of [
    ["request", "manager-leave-decision.integration.test.ts"],
    ["evidence", "static-demo.spec.ts"],
    ["payroll", "payroll-period-lifecycle.test.ts"],
    ["governance", "risk-tiers.test.ts"],
  ]) {
    await page.goto(base + "/#/technical?panel=" + panel);
    const desk = page.locator(".case-guide");
    await expect(desk.locator('a[href$="/' + file + '"]')).toBeVisible();
    for (const link of await desk.locator('a[href^="https://"]').all()) {
      const href = await link.getAttribute("href");
      expect(
        href === repository || href?.startsWith(repository + "/blob/main/"),
      ).toBe(true);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
