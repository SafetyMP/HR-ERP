import { test, expect } from "@playwright/test";

test.use({ acceptDownloads: false });
test.beforeEach(async ({ page }) => {
  page.on("download", () => {
    throw new Error("This exercise must remain in the browser.");
  });
});
const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";

for (const width of [390, 1280]) {
  test(
    "HR checks a booking, hands off and retries the fix at " + width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 860 });
      await page.goto(base + "/");
      const heading = page.getByRole("heading", { level: 1 });
      const button = (name: string) => page.getByRole("button", { name });
      const fits = async () =>
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      await expect(heading).toHaveText("Would you release this HR update?");
      await expect(page.getByText(/rebooking flights/)).toContainText(
        "cover shifts",
      );
      const expectPlanner = async (stage: string) => {
        await expect(page.locator(".lp-step")).toContainText(stage);
        await expect(
          page.locator(".lp a[href^='#'],.release-case"),
        ).toHaveCount(0);
        await expect(
          page.getByRole("region", { name: "Leave estimate" }),
        ).toBeVisible();
      };
      await expectPlanner("1 of 3");
      await expect(page.getByText(/HR ERP helps employers/)).toContainText(
        "who should review",
      );
      await expect(page.locator(".lp-message")).toContainText("ten days");
      const trip = page.getByLabel("Trip length");
      await expect(trip).toHaveValue("10");
      await fits();
      await page.screenshot({
        path: "artifacts/navigation-redesign/leave-plan-" + width + ".png",
      });
      await trip.selectOption("9");
      await expect(page.locator(".lp-message")).toContainText("9 days");
      await button("Check the statement").press("Enter");
      await expect(heading).toBeFocused();
      await expectPlanner("2 of 3");
      const panel = page.getByRole("region", { name: "Leave estimate" });
      await expect(panel).toContainText("0 h left");
      await trip.selectOption("10");
      await expect(panel).toContainText("8 h left");
      await expect(panel).toContainText("8 h short");
      await fits();
      await button("Pass the balance").click();
      await expect(heading).toHaveText("Hold this update.");
      await expect(page.getByText("Reconsider your call.")).toBeVisible();
      await expect(page.getByText(/plan is 8 hours short/)).toBeVisible();
      await expectPlanner("3 of 3");
      await expect(page.getByText(/For four weeks,/)).toContainText(
        "current release approver",
      );
      await expect(page.getByText(/two managers/)).toBeVisible();
      await page.screenshot({
        path: "artifacts/navigation-redesign/leave-outcome-" + width + ".png",
        fullPage: true,
      });
      const price = page.locator(".case-totals");
      await expect(price).toContainText("-$150");
      await button("Pilot wider review").click();
      await expect(page.locator(".pilot-choice")).toContainText(
        "falls short by $150",
      );
      await button("30 minutes recovered").click();
      await expect(page.locator(".pilot-choice")).toHaveCount(0);
      await expect(price).toContainText("$300");
      await button("Pilot wider review").click();
      await expect(page.locator(".pilot-choice")).toContainText(
        "Funding never approves a release",
      );
      await expect(trip).toHaveValue("10");
      await page.getByLabel("What else changed?").selectOption("combined");
      await expect(page.getByText("3 checks to assign")).toBeVisible();
      await expect(page.getByText(/separate pay run evidence/)).toBeVisible();
      await page.getByText("Calculation maintainer", { exact: true }).click();
      await fits();
      await button("Ask QA to trace the balance").click();
      await expect(page.locator(".qa-handoff")).toContainText(
        "original update remains on hold",
      );
      await button("Return to Alex’s trip").click();
      await expect(price).toContainText("$300");
      await button("Corrected lookup").click();
      await expect(panel.getByText("8 h short", { exact: true })).toHaveCount(
        2,
      );
      await button("Pass the balance").click();
      await expect(heading).toHaveText("The balance checks out.");
      await expect(page.getByText("3 checks to assign")).toBeVisible();
      await trip.selectOption("9");
      await button("Technical review").click();
      const desk = page.locator("#balance-replay");
      await expect(desk).toContainText("9 days (72 h) · Corrected lookup");
      await expect(desk).toContainText(
        "Payroll reviewer, Calculation maintainer",
      );
      await expect(
        desk.getByText("Request a trace", { exact: true }),
      ).toHaveCount(3);
      await button("Request trace A").click();
      const trace = page.locator(".qa-trace");
      await expect(trace).toContainText("Hold for correction");
      await page.screenshot({
        path: "artifacts/navigation-redesign/hr-trace-" + width + ".png",
        fullPage: true,
      });
      await button("Retest this build at noon").click();
      await expect(trace).toContainText("Source check passes");
      await button("Retest just before noon").click();
      await expect(trace).toContainText("Hold for correction");
      await button("Request trace B").click();
      await expect(trace).toContainText("Source check passes");
      await fits();
      await trip.selectOption("10");
      await expect(trace).toHaveCount(0);
      await expect(desk).toContainText("10 days (80 h)");
      await button("Return to Alex’s trip").click();
      await expect(heading).toHaveText("The balance checks out.");
      await expect(page.getByLabel("What else changed?")).toHaveValue(
        "combined",
      );
      await button("Equal hours, different dates").click();
      await button("Hold for QA").click();
      await expect(page.getByText(/misses this date error/)).toBeVisible();
      await button("Start over").press("Enter");
      await expect(heading).toHaveText("Would you release this HR update?");
      expect(errors).toEqual([]);
    },
  );
}
