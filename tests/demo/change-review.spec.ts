import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
for (const width of [390, 1280]) {
  test("QA can replay a mixed change at " + width, async ({ page }, info) => {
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
    await region.getByText("Replay with engineering").click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      region.getByRole("button", { name: "Download QA worksheet" }).click(),
    ]);
    const path = await download.path();
    const exported = JSON.parse(await readFile(path, "utf8"));
    const run = (file: string) =>
      execFileSync(
        process.execPath,
        ["--import", "tsx", "scripts/review-change.ts", "--replay", file],
        { encoding: "utf8", stdio: "pipe" },
      );
    const reply = JSON.parse(run(path));
    expect(reply).toMatchObject(exported);
    expect(reply.governance.suggestedTier).toBe("T3");
    expect(reply.finding.result).toBe("trace-required");
    const edited = info.outputPath("edited.json");
    exported.finding.result = "match";
    await writeFile(edited, JSON.stringify(exported));
    expect(() => run(edited)).toThrow(/differs/);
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
