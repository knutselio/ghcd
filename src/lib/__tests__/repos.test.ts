import { describe, expect, it } from "vitest";
import { buildReposQuery, mapRepoResponse, summarizeRepos } from "../repos";
import { timeAgo } from "../timeAgo";
import type { CheckState, RepoData } from "../types";

// Shape taken from a real `gh api graphql` response for this query.
function repo(overrides: Partial<RepoData> = {}, ci: CheckState | null = "SUCCESS"): RepoData {
  return {
    nameWithOwner: "acme/web",
    name: "web",
    owner: { login: "acme" },
    description: "Web app",
    url: "https://github.com/acme/web",
    isPrivate: false,
    isArchived: false,
    pullRequests: { totalCount: 3 },
    issues: { totalCount: 20 },
    refs: { totalCount: 4 },
    latestRelease: null,
    defaultBranchRef: {
      name: "main",
      target: {
        abbreviatedOid: "d986820",
        messageHeadline: "Fix things",
        committedDate: "2026-12-07T10:39:17Z",
        url: "https://github.com/acme/web/commit/d986820",
        statusCheckRollup: ci ? { state: ci } : null,
      },
    },
    ...overrides,
  };
}

describe("buildReposQuery", () => {
  it("aliases each repo and passes owner/name as variables", () => {
    const { query, variables } = buildReposQuery(["acme/web", "other/api"]);
    expect(variables).toEqual({ o0: "acme", n0: "web", o1: "other", n1: "api" });
    expect(query).toContain("query($o0:String!,$n0:String!,$o1:String!,$n1:String!)");
    expect(query).toContain("r0:repository(owner:$o0,name:$n0){...RepoFields}");
    expect(query).toContain("r1:repository(owner:$o1,name:$n1){...RepoFields}");
    expect(query).toContain("fragment RepoFields on Repository");
    expect(query).not.toContain("acme");
  });
});

describe("mapRepoResponse", () => {
  const repos = ["acme/web", "acme/missing"];

  it("marks only the null alias as failed with a not-found message", () => {
    const results = mapRepoResponse(repos, {
      data: { r0: repo(), r1: null },
      errors: [{ type: "NOT_FOUND", path: ["r1"], message: "Could not resolve to a Repository" }],
    });
    expect(results["acme/web"].data?.nameWithOwner).toBe("acme/web");
    expect(results["acme/missing"].error).toMatch(/^Not found, or no access/);
  });

  it("keeps repo data when an error only hits a nested field", () => {
    const results = mapRepoResponse(["acme/web"], {
      data: { r0: repo() },
      errors: [{ path: ["r0", "latestRelease"], message: "Something went wrong" }],
    });
    expect(results["acme/web"]).toEqual({ data: repo() });
  });

  it("passes through other errors, such as org access restrictions", () => {
    const results = mapRepoResponse(["acme/web"], {
      data: { r0: null },
      errors: [{ type: "FORBIDDEN", path: ["r0"], message: "OAuth App access restrictions" }],
    });
    expect(results["acme/web"].error).toBe("OAuth App access restrictions");
  });

  it("handles empty repos and missing release or checks", () => {
    const empty = repo({ defaultBranchRef: null, refs: { totalCount: 0 } });
    const results = mapRepoResponse(["acme/web"], { data: { r0: empty }, errors: [] });
    expect(results["acme/web"].data?.defaultBranchRef).toBeNull();
  });

  it("shows a query-level error, such as a rate limit, on every card", () => {
    const results = mapRepoResponse(repos, {
      data: null,
      errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }],
    });
    expect(results["acme/web"].error).toBe("API rate limit exceeded");
    expect(results["acme/missing"].error).toBe("API rate limit exceeded");
  });

  it("falls back to the not-found message when there is no data and no error", () => {
    const results = mapRepoResponse(repos, { data: null, errors: [] });
    expect(results["acme/web"].error).toMatch(/^Not found, or no access/);
  });
});

describe("summarizeRepos", () => {
  it("sums open PRs and counts failing or erroring CI", () => {
    const summary = summarizeRepos({
      a: { data: repo({}, "FAILURE") },
      b: { data: repo({ pullRequests: { totalCount: 2 } }, "ERROR") },
      c: { data: repo({}, "PENDING") },
      d: { data: repo({ defaultBranchRef: null }) },
      e: { data: repo({}, null) },
      f: { error: "nope" },
      g: { loading: true },
    });
    expect(summary).toEqual({ openPrs: 14, failingCi: 2 });
  });
});

describe("timeAgo", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  it.each([
    ["2026-12-07T11:59:30Z", "just now"],
    ["2026-12-07T11:55:00Z", "5m ago"],
    ["2026-12-07T10:00:00Z", "2h ago"],
    ["2026-12-04T12:00:00Z", "3d ago"],
    ["2026-10-01T12:00:00Z", "2mo ago"],
    ["2024-12-01T12:00:00Z", "2y ago"],
    ["2026-12-08T12:00:00Z", "just now"],
  ])("formats %s as %s", (iso, expected) => {
    expect(timeAgo(iso, now)).toBe(expected);
  });
});
