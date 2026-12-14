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
      await expectPlanner("1 of 4");
      await expect(page.getByText(/Use HR ERP/)).toContainText(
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
      await expectPlanner("2 of 4");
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
      await expectPlanner("3 of 4");
      await expect(page.getByText(/For four weeks,/)).toContainText(
        "current release approver",
      );
      await expect(page.getByText(/how managers respond/)).toBeVisible();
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

for (const width of [390, 1280]) {
  test(
    "The release approver distinguishes an untested approval from an unnecessary delay at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 860 });
      await page.goto(base + "/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const scope = page.getByLabel("What else changed?");
      const trip = page.getByLabel("Trip length");
      const round = page.getByRole("region", { name: "Release decision" });
      const report = page.locator(".lp-tab-report");
      const verdict = page.locator(".lp-verdict");
      await trip.selectOption("9");
      await button("Check the statement").click();
      await button("Hold for QA").click();
      await expect(page.getByText(/Try ten days instead/)).toBeVisible();
      await button("30 minutes recovered").click();
      await button("Review the corrected update").press("Enter");
      await expect(
        page.getByRole("heading", { name: "Can this fix go live?" }),
      ).toBeFocused();
      await expect(page.getByText(/You’re the release approver/)).toContainText(
        "9-day",
      );
      await expect(page.getByText(/You’re the release approver/)).toContainText(
        "72 hours",
      );
      await expect(round).toContainText("1 of 2 checks supported");
      await button("Release this update").click();
      await expect(verdict).toContainText("You released with a gap");
      await button("Hold for evidence").click();
      await expect(verdict).toContainText("A check is still missing");
      await button("Approval first").press("Enter");
      await expect(verdict).toHaveCount(0);
      await expect(report).toContainText("approval Recorded");
      await expect(report).toContainText("denial Blocked");
      await expect(round).toContainText("2 of 2 checks supported");
      await button("Release this update").click();
      await expect(verdict).toContainText("One decision stood");
      await expect(verdict).toContainText("arranges cover");
      await button("Denial first").click();
      await expect(verdict).toHaveCount(0);
      await expect(report).toContainText("denial Recorded");
      await expect(report).toContainText("approval Blocked");
      await button("Release this update").click();
      await page.screenshot({
        path: "artifacts/navigation-redesign/release-" + width + ".png",
        fullPage: true,
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Technical review").click();
      await expect(page.locator(".qa-handoff")).toContainText(
        "Corrected lookup",
      );
      await button("Request trace A").click();
      await button("Return to Alex’s trip").click();
      await expect(verdict).toContainText("One decision stood");
      await expect(verdict).toContainText("stays on the schedule");
      await expect(report).toContainText("denial Recorded");
      await expect(page.locator(".case-totals")).toContainText("$300");
      await trip.selectOption("10");
      await expect(report).toHaveCount(0);
      await expect(verdict).toHaveCount(0);
      await expect(round).toContainText("1 of 2 checks supported");
      await scope.selectOption("statement");
      await expect(round).toContainText("1 of 1");
      await button("Hold for evidence").click();
      await expect(verdict).toContainText("unnecessary hold");
      await scope.selectOption("pay");
      await expect(verdict).toHaveCount(0);
      await button("Release this update").click();
      await expect(verdict).toContainText("Payroll reviewer");
      await scope.selectOption("combined");
      await expect(round).toContainText("1 of 3");
      await button("Hold for evidence").click();
      await expect(verdict).toContainText("Calculation maintainer");
      await scope.selectOption("leave");
      await expect(round).toContainText("1 of 2 checks supported");
      await button("Return to HR’s response").click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Hold this update.",
      );
      await expect(
        page.getByText("Your call fits the evidence."),
      ).toBeVisible();
      const link = page.getByRole("link", { name: /SafetyMP/ });
      await expect(link).toHaveAttribute(
        "href",
        "https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/hr.md",
      );
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("target", "_blank");
      await button("Start over").click();
      await expect(round).toHaveCount(0);
      await expect(trip).toHaveValue("10");
    },
  );
}
