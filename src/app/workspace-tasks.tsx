"use client";

import Link from "next/link";
import { useState } from "react";
import {
  type AppRole,
  roleLabel,
  searchNavigation,
} from "@/lib/navigation/role-nav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const roles: AppRole[] = ["employee", "manager", "hr"];
const shortcuts = [
  "/employee/paystub",
  "/employee/time",
  "/employee/pto",
  "/employee/benefits",
  "/employee/profile",
];

export function WorkspaceTasks() {
  const [role, setRole] = useState<AppRole>("employee");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const groups = searchNavigation(role, query);
  const tasks = groups.flatMap((group) => group.items);
  const compact = role === "employee" && !query.trim() && !all;
  return (
    <section
      aria-labelledby="task-heading"
      className="rounded-2xl border bg-card p-5"
    >
      <h2 id="task-heading" className="font-semibold text-lg">
        Find a task
      </h2>
      <p className="text-sm mt-1 text-muted-foreground">
        Browse connected workspaces. Choosing a workspace keeps your account and
        permissions. Open a task to check access.
      </p>
      <div className="my-4 grid gap-3 sm:grid-cols-[1fr_2fr]">
        <label className="grid gap-1 text-sm font-medium">
          Workspace
          <select
            className="rounded-md border border-input bg-background px-3 min-h-11"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as AppRole);
              setQuery("");
              setAll(false);
            }}
          >
            {roles.map((r) => (
              <option value={r} key={r}>
                {roleLabel(r)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Search tasks
          <Input
            type="search"
            className="min-h-11"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              {
                employee: "Try vacation or paystub",
                manager: "Try offers or reviews",
                hr: "Try payroll or benefits",
              }[role]
            }
          />
        </label>
      </div>
      <p role="status" className="mb-2 text-sm">
        {compact
          ? "Employee shortcuts"
          : tasks.length
            ? tasks.length + (tasks.length === 1 ? " task" : " tasks")
            : "No matching tasks. Try another term or workspace."}
      </p>
      <div className="flex gap-2 flex-wrap">
        {tasks
          .filter((item) => !compact || shortcuts.includes(item.href))
          .map((item) => (
            <Button
              key={item.href}
              asChild
              variant="outline"
              className="min-h-11"
            >
              <Link prefetch={false} href={item.href}>
                {item.label}
              </Link>
            </Button>
          ))}
        {!query.trim() && role === "employee" && (
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => setAll(!all)}
          >
            {all ? "Show shortcuts" : "Show all employee tasks"}
          </Button>
        )}
        {query && (
          <Button variant="ghost" onClick={() => setQuery("")}>
            Clear search
          </Button>
        )}
      </div>
    </section>
  );
}
