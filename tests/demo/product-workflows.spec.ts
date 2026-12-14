import { expect, test } from "@playwright/test";
import { navForRole } from "../../src/lib/navigation/role-nav";
import { features } from "../../src/lib/navigation/feature-map";
const base = process.env.DEMO_BASE_PATH ?? "/HR-ERP";
test.use({ acceptDownloads: false });
for (const width of [390, 1280])
  test(
    "Search all workspaces and challenge a recommendation at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await page.goto(base + "/");
      await expect(button("Try AI proposal review")).toHaveCount(0);
      await button("Technical review").click();
      await expect(button("Find a workspace task")).toBeInViewport();
      await expect(button("Try AI proposal review")).toBeInViewport();
      await button("Request trace A").click();
      const unwanted: string[] = [];
      page.on("download", (d) => unwanted.push(d.suggestedFilename()));
      page.on("request", (r) => {
        if (["xhr", "fetch"].includes(r.resourceType())) unwanted.push(r.url());
      });
      await button("Find a workspace task").press("Enter");
      const finder = page.getByRole("region", {
        name: "Workspace task finder",
      });
      const search = finder.getByLabel("Search tasks");
      const role = finder.getByRole("combobox", {
        name: "Workspace",
        exact: true,
      });
      const inside = finder.locator(".hr-files");
      await expect(
        page.getByRole("heading", { name: "Find a workspace task" }),
      ).toBeFocused();
      for (const workspace of ["employee", "manager", "hr"] as const) {
        await role.selectOption(workspace);
        for (const item of navForRole(workspace)) {
          await finder
            .getByRole("button", { name: item.label, exact: true })
            .click();
          const path = "src/app" + item.href + "/page.tsx";
          const topic = features.find((f) => f.entries.includes(path))!;
          await expect(inside).toContainText(item.href);
          const links = await inside
            .locator("a")
            .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
          expect(links).toEqual(
            [path, topic.code[0], topic.verification[0]].map(
              (p) => "https://github.com/SafetyMP/HR-ERP/blob/main/" + p,
            ),
          );
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
      }
      await search.fill("offers");
      await expect(finder).toContainText("No matching tasks");
      await expect(inside.getByRole("link")).toHaveCount(0);
      await search.fill("close");
      await button("Payroll runs").click();
      await button("Inspect module checks").click();
      await expect(page.getByLabel("Feature", { exact: true })).toHaveValue(
        "close",
      );
      await button("Find a workspace task").click();
      await button("Recruiting").click();
      await button("Review a screening proposal").press("Enter");
      const panel = page.getByRole("region", { name: "AI proposal simulator" });
      const output = panel.getByRole("status");
      const actor = panel.getByLabel("Act as");
      await expect(panel).toContainText("[REDACTED_EMAIL]");
      await expect(panel).not.toContainText("applicant@example.test");
      await button("Approve proposal").click();
      await expect(output).toContainText("Role blocked");
      await actor.selectOption("hr_admin");
      await button("Approve proposal").click();
      await expect(output).toContainText("PROPOSED → APPROVED is invalid");
      await button("Send for review").click();
      await button("Reject proposal").click();
      await button("Simulate execution").click();
      await expect(output).toContainText("REJECTED → EXECUTED is invalid");
      await button("Reset proposal").click();
      await expect(actor).toHaveValue("manager");
      await expect(output).toContainText("PROPOSED");
      await button("Send for review").click();
      await actor.selectOption("hr_admin");
      await button("Approve proposal").click();
      await expect(output).toContainText("APPROVED");
      await button("Find a workspace task").click();
      await expect(button("Recruiting")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await button("Try AI proposal review").click();
      await expect(output).toContainText("APPROVED");
      await actor.selectOption("payroll_admin");
      await button("Simulate execution").click();
      await expect(output).toContainText("Execution simulated once");
      await button("Simulate execution").click();
      await expect(output).toContainText("EXECUTED → EXECUTED is invalid");
      await button("Back to balance replay").click();
      await expect(page.locator(".qa-trace")).toContainText(
        "Hold for correction",
      );
      expect(unwanted).toEqual([]);
    },
  );
