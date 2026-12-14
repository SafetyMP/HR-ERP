import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";

for (const width of [390, 1280]) {
  test(`the opening PTO action has readable text at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto(base + "/");
    const entry = page.getByRole("button", {
      name: "Check the statement",
    });
    const opening = page.locator('[data-case-opening="hr"]');
    await expect(opening).toContainText("You’re the HR reviewer");
    await expect(opening).toContainText("paid time off (PTO)");
    await expect(opening).toContainText("December 10 at noon UTC");
    await expect(opening).toContainText("before the update goes live");
    await expect(entry).toBeVisible();
    await expect(entry).toBeInViewport({ ratio: 1 });
    const contrast = await entry.evaluate((e) => {
      const style = getComputedStyle(e);
      const luminance = (color: string) => {
        const channels = color
          .match(/\d+/g)
          ?.slice(0, 3)
          .map((value) => {
            const srgb = Number(value) / 255;
            return srgb <= 0.04045
              ? srgb / 12.92
              : ((srgb + 0.055) / 1.055) ** 2.4;
          });
        if (!channels || channels.length !== 3)
          throw new Error(`Unexpected color: ${color}`);
        return (
          0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
        );
      };
      const colors = [luminance(style.color), luminance(style.backgroundColor)];
      return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
}

test("People Ops makes a scoped release call and can take away the evidence", async ({
  page,
}) => {
  const errors: string[] = [];
  const unexpected: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.protocol !== "blob:" &&
      (request.method() !== "GET" || url.pathname.split("/").includes("api"))
    )
      unexpected.push(request.url());
  });
  await page.goto(base + "/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Can Alex cover ten days off?",
  );
  await expect(
    page.getByText("Reopen the November payroll handoff", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "QA exercises" }).press("Enter");
  await page
    .getByRole("link", { name: "Start the PTO regression check" })
    .press("Enter", { timeout: 5000 });
  const desk = page.getByRole("region", { name: "Can this balance go live?" });
  await expect(
    desk.getByRole("heading", { name: "Release handoff" }),
  ).toHaveCount(0);
  await desk.getByRole("button", { name: "Open the QA packet" }).press("Enter");
  await expect(
    desk.getByRole("heading", {
      name: "What would you tell the release approver?",
    }),
  ).toBeFocused();
  await desk.getByRole("radio", { name: "Pass this balance check" }).check();
  await desk
    .getByRole("button", { name: "Check my recommendation" })
    .press("Enter");
  const result = desk.getByRole("region", { name: "Release handoff" });
  await expect(
    result.getByRole("heading", { name: "Release handoff" }),
  ).toBeFocused();
  await expect(result).toContainText("Hold this build for QA");
  await expect(result).toContainText("88 h");
  await expect(result).toContainText("72 h");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    result.getByRole("button", { name: "Download QA note" }).click(),
  ]);
  const note = await readFile(await download.path(), "utf8");
  expect(note).toMatch(/2026-12-10T12:00:00.000Z/);
  expect(note).toContain("Candidate: Build A");
  expect(note).toContain(
    "Fixture state: Effective and future-dated statements both present",
  );
  expect(note).toContain("Next owner: QA release reviewer");
  await expect(
    result.getByText("Start with the single regression test"),
  ).toBeVisible();
  expect(note).toContain("Observed: 88 h");
  expect(note).toContain("Expected: 72 h");
  expect(note).toContain("Not a release approval or leave decision");
  const select = desk.getByRole("combobox", { name: "QA packet", exact: true });
  await select.selectOption("future-only");
  await expect(result).toHaveCount(0);
  await desk.getByRole("button", { name: "Open the QA packet" }).click();
  await desk.getByRole("radio", { name: "Hold this balance check" }).check();
  await desk.getByRole("button", { name: "Check my recommendation" }).click();
  await expect(result).toContainText("No effective statement");
  await expect(result).toContainText("not zero hours");
  await select.selectOption("effective");
  await expect(result).toHaveCount(0);
  await desk.getByRole("button", { name: "Open the QA packet" }).click();
  await desk.getByRole("radio", { name: "Pass this balance check" }).check();
  await desk.getByRole("button", { name: "Check my recommendation" }).click();
  await expect(result).toContainText("This balance check passes");
  await page.setViewportSize({ width: 390, height: 820 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await result.getByRole("button", { name: "Try this packet again" }).click();
  await expect(
    desk.getByRole("button", { name: "Open the QA packet" }),
  ).toBeFocused();
  expect(errors).toEqual([]);
  expect(unexpected).toEqual([]);
});
