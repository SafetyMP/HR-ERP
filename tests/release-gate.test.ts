import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import {
  githubClient,
  releaseTarget,
  releaseTargetFromEnvironment,
  validateReleaseGate,
  verifyReleaseGate,
} from "../scripts/release-gate.mjs";

const sha = "a".repeat(40);
const repository = "SafetyMP/HR-ERP";
const target = { repository, branch: "main", sha };
const run = {
  id: 12,
  name: "Main validation and demo",
  path: ".github/workflows/deploy.yml",
  event: "push",
  head_branch: "main",
  head_sha: sha,
  head_repository: { full_name: repository },
  status: "completed",
  conclusion: "success",
};
// Use GitHub's actual job labels independently of the validator's required list.
const jobs = [
  "ci / web",
  "ci / container",
  "ci / python-pipelines",
  "qa / vitest-shard (1)",
  "qa / vitest-shard (2)",
  "qa / integration",
  "qa / e2e",
].map((name) => ({
  name,
  head_sha: sha,
  status: "completed",
  conclusion: "success",
}));

describe("protected branch release gate", () => {
  it("checks out only literal protected refs and checks the SHA before install", () => {
    const workflow = parse(
      readFileSync(".github/workflows/semantic-release.yml", "utf8"),
    );
    const steps = workflow.jobs.release.steps;
    const checkouts = steps.filter((step: { uses?: string }) =>
      step.uses?.startsWith("actions/checkout@"),
    );
    expect(checkouts).toEqual(steps.slice(0, 2));
    for (const [index, branch] of ["main", "master"].entries()) {
      const checkout = checkouts[index];
      expect(checkout.if).toBe(
        `(github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/${branch}') || ` +
          `(github.event_name == 'workflow_run' && github.event.workflow_run.head_branch == '${branch}')`,
      );
      expect(checkout.with).toEqual({
        ref: `refs/heads/${branch}`,
        "fetch-depth": 0,
        "persist-credentials": false,
      });
    }
    expect(steps[2].env).toEqual({
      UPSTREAM_SHA: "${{ github.event.workflow_run.head_sha }}",
    });
    expect(steps[3].uses).toMatch(/^actions\/setup-node@/);
    expect(steps[4].run).toBe("npm ci --ignore-scripts");
  });

  it("requires the upstream SHA even if HEAD matches the default branch", () => {
    const workflow = parse(
      readFileSync(".github/workflows/semantic-release.yml", "utf8"),
    );
    const check = workflow.jobs.release.steps[2];
    expect(check.if).toBeUndefined();
    expect(check["continue-on-error"]).toBeUndefined();
    const other = "b".repeat(40);
    for (const [event, upstream, fallback, expected] of [
      ["workflow_run", sha, other, 0],
      ["workflow_run", other, sha, 1],
      ["workflow_run", "", sha, 1],
      ["workflow_dispatch", "", sha, 0],
      ["workflow_dispatch", sha, other, 1],
      ["workflow_dispatch", sha, "", 1],
      ["pull_request", sha, sha, 1],
    ] as const) {
      // Run the actual pre-install step with a fixed checkout and synthetic event.
      const result = spawnSync("bash", ["-e"], {
        input: `git() { test "$*" = "rev-parse HEAD" && echo "${sha}"; }\n${check.run}`,
        env: {
          NODE_ENV: "test",
          GITHUB_EVENT_NAME: event,
          UPSTREAM_SHA: upstream,
          GITHUB_SHA: fallback,
        },
      });
      expect(result.status, `${event} with upstream SHA "${upstream}"`).toBe(
        expected,
      );
    }
  });

  it("accepts only explicit upstream identity fields and retains their trust checks", () => {
    const env = {
      GITHUB_EVENT_NAME: "workflow_run",
      GITHUB_REPOSITORY: repository,
      GITHUB_REF: "refs/heads/main",
      GITHUB_SHA: "b".repeat(40),
      UPSTREAM_EVENT: "push",
      UPSTREAM_CONCLUSION: "success",
      UPSTREAM_REPOSITORY: repository,
      UPSTREAM_NAME: "Main validation and demo",
      UPSTREAM_BRANCH: "main",
      UPSTREAM_SHA: sha,
      GITHUB_EVENT_PATH: "/must/not/be/read",
    };
    expect(releaseTargetFromEnvironment(env)).toEqual(target);
    expect(() =>
      releaseTargetFromEnvironment({
        ...env,
        UPSTREAM_REPOSITORY: "fork/HR-ERP",
      }),
    ).toThrow();
    expect(() =>
      releaseTargetFromEnvironment({ ...env, UPSTREAM_SHA: "" }),
    ).toThrow();
    expect(() =>
      releaseTargetFromEnvironment({ ...env, UPSTREAM_EVENT: "pull_request" }),
    ).toThrow();
  });

  it("allows only fixed GitHub read endpoints and refuses redirects", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const get = githubClient("test-token", repository, fetchImpl);
    await expect(
      get(
        `actions/workflows/deploy.yml/runs?head_sha=${sha}&event=push&per_page=100`,
      ),
    ).resolves.toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledWith(
      `https://api.github.com/repos/${repository}/actions/workflows/deploy.yml/runs?head_sha=${sha}&event=push&per_page=100`,
      expect.objectContaining({ redirect: "error" }),
    );
    fetchImpl.mockClear();
    for (const path of [
      "https://attacker.invalid/",
      "//attacker.invalid/",
      "../../user",
      "releases/latest#fragment",
      "releases/latest\n",
      `actions/workflows/deploy.yml/runs?head_sha=${sha}&event=push&per_page=100&extra=secret`,
      "git/ref/heads/main/../../secrets",
      "actions/runs/12%2f..%2f/jobs?filter=latest&per_page=100&page=1",
    ]) {
      await expect(get(path)).rejects.toThrow(/Unsupported/);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
    for (const repo of [
      "owner/..",
      "owner/.",
      "owner/repo\n",
      "owner/repo?secret=x",
      "owner/repo/extra",
    ]) {
      expect(() => githubClient("test-token", repo, fetchImpl)).toThrow(
        /repository/,
      );
    }
  });

  it("binds workflow_run to the upstream tested SHA rather than the default branch SHA", () => {
    expect(
      releaseTarget(
        "workflow_run",
        { workflow_run: run },
        repository,
        "refs/heads/main",
        "b".repeat(40),
      ),
    ).toEqual(target);
  });

  it.each([
    { ...run, event: "pull_request" },
    { ...run, conclusion: "failure" },
    { ...run, head_repository: { full_name: "fork/HR-ERP" } },
    { ...run, name: "Quality gate" },
    { ...run, head_branch: "feature" },
  ])("rejects untrusted or unsuccessful upstream execution", (untrusted) => {
    expect(() =>
      releaseTarget(
        "workflow_run",
        { workflow_run: untrusted },
        repository,
        "",
        "",
      ),
    ).toThrow();
  });

  it("allows manual releases only from full protected branch refs", () => {
    for (const branch of ["main", "master"]) {
      expect(
        releaseTarget(
          "workflow_dispatch",
          {},
          repository,
          `refs/heads/${branch}`,
          sha,
        ),
      ).toEqual({ repository, branch, sha });
    }
    for (const ref of [
      "refs/heads/feature",
      "refs/tags/v1.0.0",
      "main",
      "master",
    ]) {
      expect(() =>
        releaseTarget("workflow_dispatch", {}, repository, ref, sha),
      ).toThrow();
    }
  });

  it("requires the current protected branch head", () => {
    expect(() => validateReleaseGate(target, sha, run, jobs)).not.toThrow();
    expect(() =>
      validateReleaseGate(target, "b".repeat(40), run, jobs),
    ).toThrow(/no longer/);
  });

  it.each(jobs)(
    "requires exactly one successful $name job for the tested SHA",
    (job) => {
      const others = jobs.filter(({ name }) => name !== job.name);
      const error = `Release check did not pass: ${job.name}`;
      expect(() => validateReleaseGate(target, sha, run, others)).toThrow(
        error,
      );
      expect(() =>
        validateReleaseGate(target, sha, run, [...jobs, job]),
      ).toThrow(error);
      for (const change of [
        { head_sha: "b".repeat(40) },
        { status: "in_progress" },
        ...["failure", "skipped", "cancelled", "neutral"].map((conclusion) => ({
          conclusion,
        })),
      ]) {
        expect(() =>
          validateReleaseGate(target, sha, run, [
            ...others,
            { ...job, ...change },
          ]),
        ).toThrow(error);
      }
    },
  );

  it("rejects a successful lookalike workflow or still-running rerun", () => {
    expect(() =>
      validateReleaseGate(
        target,
        sha,
        { ...run, path: ".github/workflows/other.yml" },
        jobs,
      ),
    ).toThrow();
    expect(() =>
      validateReleaseGate(target, sha, { ...run, status: "in_progress" }, jobs),
    ).toThrow();
  });

  it("does not let an earlier success hide a newer failed run", async () => {
    const get = async (path: string) => {
      if (path.startsWith("git/ref/")) return { object: { sha } };
      if (path.includes("/runs?"))
        return {
          workflow_runs: [run, { ...run, id: 13, conclusion: "failure" }],
        };
      expect(path).toContain("/13/jobs?");
      return { jobs, total_count: jobs.length };
    };
    await expect(verifyReleaseGate(target, get)).rejects.toThrow(
      /no successful/,
    );
  });

  it("reads every jobs page before checking the required gates", async () => {
    const get = async (path: string) => {
      if (path.startsWith("git/ref/")) return { object: { sha } };
      if (path.includes("/runs?")) return { workflow_runs: [run] };
      return {
        jobs: path.endsWith("page=1") ? jobs.slice(0, 3) : jobs.slice(3),
        total_count: jobs.length,
      };
    };
    await expect(verifyReleaseGate(target, get)).resolves.toEqual(run);
  });
});
