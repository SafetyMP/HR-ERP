import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceTasks } from "@/app/workspace-tasks";
import { HomeDevFooter } from "@/app/home-dev-footer";
import { features } from "@/lib/navigation/feature-map";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
const pages = features
  .flatMap((f) => f.entries)
  .filter((path) => path.endsWith("/page.tsx") && !path.includes("["))
  .map((path) => path.slice("src/app".length, -"/page.tsx".length))
  .filter(Boolean);
const links = () =>
  screen.getAllByRole("link").map((a) => a.getAttribute("href")!.split("?")[0]);
const workspace = /^\/(employee|hr|manager)(\/|$)/;
it("connects each static workspace page through the correct task filter", () => {
  render(<WorkspaceTasks />);
  for (const role of ["employee", "manager", "hr"]) {
    fireEvent.change(screen.getByLabelText("Workspace"), {
      target: { value: role },
    });
    if (role === "employee")
      fireEvent.click(screen.getByText("Show all employee tasks"));
    expect(links().sort()).toEqual(
      pages.filter((path) => path.split("/")[1] === role).sort(),
    );
  }
});
it("links non-workspace pages only in the developer directory and labels setup boundaries", () => {
  render(<HomeDevFooter />);
  expect(
    links()
      .filter((path) => path.startsWith("/"))
      .sort(),
  ).toEqual(pages.filter((path) => !workspace.test(path)).sort());
  expect(screen.getByText(/seeds or refreshes/)).toBeInTheDocument();
  expect(screen.getByText(/demo tenant required/)).toBeInTheDocument();
  expect(screen.getByText(/fixture viewer/)).toBeInTheDocument();
});
it("keeps development tools off production home", () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(render(<HomeDevFooter />).container).toBeEmptyDOMElement();
});
