import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";

for (const width of [390, 1280]) {
  test(
    "HR checks a booking, hands off and retries the fix at " + width,
    async ({ page }, info) => {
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
      await expect(heading).toHaveText("Can Alex cover ten days off?");
      await expect(page.getByText(/rebooking flights/)).toContainText(
        "cover shifts",
      );
      const trip = page.getByLabel("Trip length");
      await expect(trip).toHaveValue("10");
      await fits();
      await page.screenshot({
        path: "artifacts/navigation-redesign/leave-plan-" + width + ".png",
      });
      await trip.selectOption("9");
      await expect(heading).toContainText("9 days");
      await button("Check the statement").press("Enter");
      await expect(heading).toBeFocused();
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
      await page.getByLabel("What else changed?").selectOption("combined");
      await expect(page.getByText("3 checks to assign")).toBeVisible();
      await page.getByText("Calculation maintainer", { exact: true }).click();
      await fits();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        button("Download QA case").click(),
      ]);
      const file = await download.path();
      const packet = JSON.parse(await readFile(file, "utf8"));
      const replay = (file: string) =>
        execFileSync(
          process.execPath,
          ["--import", "tsx", "scripts/review-change.ts", "--replay", file],
          { encoding: "utf8", stdio: "pipe" },
        );
      const parsed = JSON.parse(replay(file));
      expect(parsed).toMatchObject(packet);
      expect(parsed).toMatchObject({
        days: 10,
        overstatement: 16,
        actualRemaining: -8,
        portalRemaining: 8,
        governance: { suggestedTier: "T3" },
      });
      const edited = info.outputPath("edited.json");
      await writeFile(edited, JSON.stringify({ ...packet, days: 9 }));
      expect(() => replay(edited)).toThrow(/differs/);
      await button("Corrected lookup").click();
      await expect(panel.getByText("8 h short", { exact: true })).toHaveCount(
        2,
      );
      await button("Pass the balance").click();
      await expect(heading).toHaveText("The balance checks out.");
      await expect(page.getByText("3 checks to assign")).toBeVisible();
      await button("Equal hours, different dates").click();
      await button("Hold for QA").click();
      await expect(page.getByText(/misses this date error/)).toBeVisible();
      await button("Start over").press("Enter");
      await expect(heading).toHaveText("Can Alex cover ten days off?");
      expect(errors).toEqual([]);
    },
  );
}
