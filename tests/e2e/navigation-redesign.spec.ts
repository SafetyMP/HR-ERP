import { expect, test } from "@playwright/test";
import { expectReadableText } from "../helpers/text-contrast";

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  // UI-only evidence: no session cookie, DB, real identity, or backend writes.
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { authenticated: true } }),
  );
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({
      status: 503,
      json: { error: { message: "Synthetic service unavailable" } },
    }),
  );
});

test("employee destinations stay available with failed summaries and search supports the keyboard", async ({
  page,
}) => {
  await page.goto("/employee");
  const nav = page.getByRole("navigation", { name: "Employee navigation" });
  await expect(
    nav.getByRole("link", { name: "Contact HR", exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Time off", exact: true }),
  ).toBeVisible();
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /Time off/i })
      .first(),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/navigation-redesign/app-employee.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Find a page", exact: true }).click();
  const search = page.getByRole("textbox", { name: "Search pages" });
  await expect(search).toBeFocused();
  await search.fill("vacation");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link")).toHaveCount(1);
  await search.press("ArrowDown");
  await expect(dialog.getByRole("link", { name: /Time off/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Find a page", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Find a page", exact: true }).click();
  await search.fill("no-matching-page");
  await expect(dialog.getByText("No matching pages")).toBeVisible();
  await dialog.getByRole("button", { name: "Show all pages" }).click();
  await expect(dialog.getByRole("link", { name: /Contact HR/ })).toBeVisible();
});

test("HR nested payroll retains one active parent and readable breadcrumbs", async ({
  page,
}) => {
  await page.goto("/hr/payroll-runs/synthetic-period");
  const nav = page.getByRole("navigation", {
    name: "HR operations navigation",
  });
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(
    nav.getByRole("link", { name: "Payroll runs", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(
    breadcrumb.getByRole("link", { name: "Payroll runs" }),
  ).toHaveAttribute("href", "/hr/payroll-runs");
  await expect(breadcrumb.getByText("Details", { exact: true })).toBeVisible();
  await expect(breadcrumb).not.toContainText("synthetic-period");
  await page.goto("/hr/dashboard");
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /Benefit change requests/ }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/navigation-redesign/app-hr.png",
    fullPage: true,
  });
});

test("mobile drawer closes after navigation and Escape restores focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/employee");
  const trigger = page.getByRole("button", { name: "Open menu" });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "Navigation menu" });
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await drawer
    .getByRole("link", { name: "Change benefits", exact: true })
    .click();
  await expect(page).toHaveURL(/\/employee\/benefits\/election-change$/);
  await expect(drawer).not.toBeVisible();
  await trigger.click();
  await expect(drawer.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(
    drawer.getByRole("link", { name: "Change benefits", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("ordinary workspace selection never changes demo identity", async ({
  page,
}) => {
  const bootstrapCalls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/auth/demo-preview")
      bootstrapCalls.push(request.url());
  });
  await page.goto("/");
  const workspaces = page.getByRole("region", {
    name: "Workspaces",
    exact: true,
  });
  const hr = workspaces.getByRole("link", { name: /HR operations/ });
  await expect(hr).toHaveAttribute("href", "/hr/dashboard");
  await hr.click();
  await expect(page).toHaveURL(/\/hr\/dashboard$/);
  expect(bootstrapCalls).toEqual([]);
});

for (const width of [390, 1280])
  test(
    "Home finds real workspace tasks and separates development previews at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const unexpected: string[] = [];
      page.on("request", (request) => {
        if (
          /^\/(global-l10n|analytics|api\/auth\/demo-preview$)/.test(
            new URL(request.url()).pathname,
          )
        )
          unexpected.push(request.url());
      });
      await page.goto("/");
      const finder = page.getByRole("region", { name: "Find a task" });
      await finder
        .getByRole("button", { name: "Show all employee tasks" })
        .click();
      await expect(finder.getByRole("link")).toHaveCount(17);
      const search = finder.getByLabel("Search tasks");
      await search.fill("vacation");
      await expect(finder.getByRole("link")).toHaveAttribute(
        "href",
        "/employee/pto",
      );
      await finder.getByLabel("Workspace").selectOption("manager");
      await search.fill("offers");
      await expect(finder.getByRole("link")).toHaveAttribute(
        "href",
        "/manager/recruiting",
      );
      await finder.getByLabel("Workspace").selectOption("hr");
      await search.fill("offers");
      await expect(finder.getByRole("link")).toHaveCount(0);
      await search.fill("close");
      const result = finder.getByRole("link");
      await expect(result).toHaveAttribute("href", "/hr/payroll-runs");
      const tools = page.locator("footer");
      await expect(tools.getByText(/seeds or refreshes/)).toBeVisible();
      await tools
        .getByText("Services, review tools and work in progress")
        .click();
      await tools.getByText("Gated previews", { exact: true }).click();
      await expect(
        tools.getByText("Production off by default", { exact: true }),
      ).toHaveCount(4);
      await expect(
        tools.getByRole("link", {
          name: "Implementation · Engagement surveys",
        }),
      ).toHaveAttribute("href", /lib\/engagement\/surveys.ts$/);
      await tools.getByText("Review controls", { exact: true }).click();
      await expect(
        tools.getByText("Local scaffold", { exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: "artifacts/navigation-redesign/app-coverage-" + width + ".png",
        fullPage: true,
      });
      expect(unexpected).toEqual([]);
      await result.click();
      await expect(page).toHaveURL(/\/hr\/payroll-runs$/);
    },
  );

for (const colorScheme of ["light", "dark"] as const) {
  test(
    "An explicit workspace theme overrides " + colorScheme + " system colors",
    async ({ page }) => {
      const opposite = colorScheme === "light" ? "dark" : "light";
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 840 });
      await page.goto("/manager/team-attendance");
      const toggle = page.getByRole("button", { name: "Toggle theme" });
      const heading = page.getByRole("heading", {
        name: "Team attendance today",
      });
      await expect(page.getByRole("button", { name: "Account" })).toBeVisible();
      await expect(page.locator("html")).toHaveCSS("color-scheme", colorScheme);
      await expectReadableText(page.getByText("People leadership"));
      await expectReadableText(heading);
      await toggle.click();
      await expect(page.locator("html")).toHaveCSS("color-scheme", opposite);
      await expectReadableText(heading);
      await expectReadableText(page.getByText(/Snapshot of who punched/));
      await page.getByRole("button", { name: "Find a page" }).click();
      const finder = page.getByRole("dialog");
      await expect(finder.getByRole("textbox")).toBeFocused();
      await expectReadableText(finder.getByRole("status"));
      await page.keyboard.press("Escape");
      await page.goto("/employee/hr-request");
      const topic = page.getByLabel("Topic");
      await expect(topic).toHaveCSS("color-scheme", opposite);
      await expectReadableText(topic);
      const send = page.getByRole("button", { name: "Submit to HR" });
      await expect(send).toBeDisabled();
      await expectReadableText(send);
      await expectReadableText(
        page.getByLabel("What do you need?"),
        "::placeholder",
      );
      await page.getByLabel("What do you need?").fill("Sample question");
      await expect(send).toBeEnabled();
      await expectReadableText(send);
      await toggle.click();
      await expect(page.locator("html")).toHaveCSS("color-scheme", colorScheme);
      await expectReadableText(topic);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    },
  );
}
