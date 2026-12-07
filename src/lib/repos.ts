import type { GraphQLError } from "./github";
import type { RepoData, RepoResult } from "./types";

/** Repos per request; also the most a user can add. */
export const MAX_REPOS = 25;

const REPO_FIELDS = `fragment RepoFields on Repository {
  nameWithOwner name owner{login} description url isPrivate isArchived
  pullRequests(states:OPEN){totalCount}
  issues(states:OPEN){totalCount}
  refs(refPrefix:"refs/heads/"){totalCount}
  latestRelease{tagName publishedAt url}
  defaultBranchRef{name target{... on Commit{
    abbreviatedOid messageHeadline committedDate url statusCheckRollup{state}
  }}}
}`;

const NOT_FOUND_MESSAGE =
  "Not found, or no access. Check the name and that your token can read private repos.";

/** One aliased `repository` field per repo (r0, r1, …), with owner/name passed as variables. */
export function buildReposQuery(repos: string[]): {
  query: string;
  variables: Record<string, string>;
} {
  const variables: Record<string, string> = {};
  const defs: string[] = [];
  const fields: string[] = [];
  repos.forEach((repo, i) => {
    const [owner, name] = repo.split("/");
    variables[`o${i}`] = owner;
    variables[`n${i}`] = name;
    defs.push(`$o${i}:String!,$n${i}:String!`);
    fields.push(`r${i}:repository(owner:$o${i},name:$n${i}){...RepoFields}`);
  });
  return { query: `query(${defs.join(",")}){${fields.join(" ")}}\n${REPO_FIELDS}`, variables };
}

/**
 * Turn a (possibly partial) GraphQL response into a result per repo.
 * A repo only failed when its alias is null: errors on nested fields also carry the
 * alias in `path[0]` while the repo data is still usable.
 */
export function mapRepoResponse(
  repos: string[],
  response: { data: Record<string, RepoData | null> | null; errors: GraphQLError[] },
): Record<string, RepoResult> {
  const results: Record<string, RepoResult> = {};
  // An error without a path hit the whole query (rate limit, timeout), not one repo
  const queryError = response.errors.find((e) => !e.path?.length);
  repos.forEach((repo, i) => {
    const alias = `r${i}`;
    const data = response.data?.[alias];
    if (data) {
      results[repo] = { data };
      return;
    }
    const error = response.errors.find((e) => e.path?.[0] === alias) ?? queryError;
    results[repo] = {
      error: !error || error.type === "NOT_FOUND" ? NOT_FOUND_MESSAGE : error.message,
    };
  });
  return results;
}

export function summarizeRepos(results: Record<string, RepoResult>): {
  openPrs: number;
  failingCi: number;
} {
  let openPrs = 0;
  let failingCi = 0;
  for (const { data } of Object.values(results)) {
    if (!data) continue;
    openPrs += data.pullRequests.totalCount;
    const state = data.defaultBranchRef?.target?.statusCheckRollup?.state;
    if (state === "FAILURE" || state === "ERROR") failingCi++;
  }
  return { openPrs, failingCi };
}
