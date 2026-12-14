import { test, expect } from "@playwright/test";
import { expectReadableText } from "../helpers/text-contrast";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
for (const colorScheme of ["light", "dark"] as const)
  test(
    "Readable planner and technical controls under " +
      colorScheme +
      " OS settings",
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 840 });
      await page.emulateMedia({ colorScheme });
      await page.goto(base + "/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await expectReadableText(page.locator(".lp-number b"), "::selection");
      await expectReadableText(page.getByLabel("Trip length"));
      await button("Check the statement").click();
      await button("Hold for QA").click();
      await button("30 minutes recovered").click();
      await expectReadableText(button("30 minutes recovered"));
      await button("Technical review").click();
      await button("Find a workspace task").click();
      const search = page.getByLabel("Search tasks");
      await search.fill("");
      await expectReadableText(search, "::placeholder");
      await search.fill("offers");
      await button("Recruiting").press("Enter");
      await expectReadableText(button("Recruiting"));
      const guide = page.locator(".hr-work:visible .hr-files");
      await expect(guide).toBeFocused();
      await expectReadableText(guide.locator("h3"), "::selection");
      await expectReadableText(guide.locator("a").first());
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.goto(base + "/#/case?revision=A&state=Pending");
      await page.getByText("Reopen the November payroll handoff").click();
      await button("PI-702 · Nov 1–15").click();
      const waiver = button("Waive Alex’s check");
      await expect(waiver).toBeDisabled();
      await expectReadableText(waiver);
    },
  );
