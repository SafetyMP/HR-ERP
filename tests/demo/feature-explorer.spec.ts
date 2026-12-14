import { expect, test } from "@playwright/test";
import { features } from "../../src/lib/navigation/feature-map";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
test.use({ acceptDownloads: false });
for (const width of [390, 1280]) {
  test(
    "The code map covers every feature and preserves the trace at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const files: string[] = [];
      page.on("download", (d) => files.push(d.suggestedFilename()));
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await page.goto(base + "/");
      await expect(button("Explore all features")).toHaveCount(0);
      await button("Technical review").click();
      await button("Request trace A").click();
      await button("Explore all features").press("Enter");
      const panel = page.locator(".hr-explorer");
      const area = panel.getByLabel("System area");
      const choose = panel.getByLabel("Feature", { exact: true });
      await expect(
        page.getByRole("heading", { name: "Explore HR ERP" }),
      ).toBeFocused();
      await button("Add approval").click();
      await expect(panel.locator("output")).toContainText(
        "Leave administrator",
      );
      await button("Next feature").click();
      await expect(choose).toHaveValue("handoff");
      let last = "";
      for (const feature of features) {
        if (last !== feature.area) await area.selectOption(feature.area);
        last = feature.area;
        await choose.selectOption(feature.id);
        await expect(
          panel.getByRole("heading", { name: feature.title, exact: true }),
        ).toBeVisible();
        if (feature.entries.length) await panel.locator("summary").click();
        const links = await panel
          .locator(".hr-files a")
          .evaluateAll((items) =>
            items.map((el) => [
              el.getAttribute("href"),
              el.getAttribute("rel"),
              el.getAttribute("target"),
            ]),
          );
        expect(links).toEqual(
          [...feature.code, ...feature.verification, ...feature.entries].map(
            (p) => [
              "https://github.com/SafetyMP/HR-ERP/blob/main/" + p,
              "noopener noreferrer",
              "_blank",
            ],
          ),
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          feature.id,
        ).toBe(true);
      }
      await area.selectOption("Payroll");
      await choose.selectOption("binding");
      await button("November · B").click();
      await expect(panel.locator("output")).toContainText("Binding rejected");
      await button("Back to balance replay").click();
      await expect(page.locator(".qa-trace")).toContainText(
        "Hold for correction",
      );
      await button("Return to Alex’s trip").click();
      await expect(panel).toHaveCount(0);
      expect(files).toEqual([]);
    },
  );
}
