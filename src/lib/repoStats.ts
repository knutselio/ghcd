import type { RepoData } from "./types";

export interface RepoStatDefinition {
  id: string;
  label: string;
  /** Path under the repo URL that the stat links to, e.g. "pulls". */
  path: string;
  getValue: (r: RepoData) => number | string;
}

export const ALL_REPO_STATS: RepoStatDefinition[] = [
  { id: "prs", label: "PRs", path: "pulls", getValue: (r) => r.pullRequests.totalCount },
  { id: "issues", label: "Issues", path: "issues", getValue: (r) => r.issues.totalCount },
  { id: "branches", label: "Branches", path: "branches", getValue: (r) => r.refs?.totalCount ?? 0 },
  {
    id: "release",
    label: "Release",
    path: "releases",
    getValue: (r) => r.latestRelease?.tagName ?? "—",
  },
];

export const DEFAULT_VISIBLE_REPO_STATS = ALL_REPO_STATS.map((s) => s.id);
