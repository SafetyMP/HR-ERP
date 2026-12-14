import { execFileSync } from "node:child_process";
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import {
  changes,
  readings,
  reviewExample,
  reviewPaths,
} from "../lib/qa/change-review";
import { leavePlan, scenarios } from "../lib/qa/leave-plan";
import { classifyFiles, loadManifest } from "./governance-manifest.mjs";

function hasKey<T extends object>(values: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(values, key);
}

// Keep validation and the bounded read on one descriptor, even if the
// download is replaced. Read one extra byte to detect growth after fstat.
function readWorksheet(file: string): string {
  const limit = 32_768;
  const fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > limit)
      throw new Error("Expected a small synthetic review file.");
    const bytes = Buffer.alloc(limit + 1);
    let used = 0;
    while (used < bytes.length) {
      const count = readSync(fd, bytes, used, bytes.length - used, null);
      if (count === 0) break;
      used += count;
    }
    if (used !== stat.size)
      throw new Error("Worksheet size changed. Download the file again.");
    return bytes.toString("utf8", 0, used);
  } finally {
    closeSync(fd);
  }
}

function replay(file: string) {
  const packet: unknown = JSON.parse(readWorksheet(file));
  if (
    !packet ||
    typeof packet !== "object" ||
    !("change" in packet) ||
    !hasKey(changes, packet.change) ||
    !("reading" in packet) ||
    !hasKey(readings, packet.reading)
  ) {
    throw new Error(
      "Unknown exercise. Use a fresh export from the change review.",
    );
  }
  const rebuilt =
    "days" in packet &&
    typeof packet.days === "number" &&
    hasKey(scenarios, packet.reading)
      ? leavePlan(packet.change, packet.reading, packet.days)
      : reviewExample(packet.change, packet.reading);
  if (!isDeepStrictEqual(packet, rebuilt))
    throw new Error("This file differs from the reproduced exercise.");
  return rebuilt;
}

function git(...args: string[]) {
  return execFileSync("git", args, { encoding: "utf8" });
}

function planForCheckout() {
  const base = git("merge-base", "origin/main", "HEAD").trim();
  // Do not collapse renames. A removed file can still need its original checks.
  const changed = git("diff", "--name-only", "--no-renames", "-z", base, "--");
  const untracked = git("ls-files", "--others", "--exclude-standard", "-z");
  const paths = (changed + untracked).split("\0").filter(Boolean);
  return {
    base,
    head: git("rev-parse", "HEAD").trim(),
    plan: reviewPaths(paths),
  };
}

try {
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 2 && args[0] === "--replay")) {
    throw new Error(
      "Usage: npm run review:change [-- --replay <synthetic-file.json>]",
    );
  }
  const review = args.length ? replay(args[1]) : planForCheckout();
  const governance = classifyFiles(review.plan.paths, loadManifest());
  console.log(JSON.stringify({ ...review, governance }, null, 2));
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Could not prepare the review.",
  );
  process.exitCode = 1;
}
