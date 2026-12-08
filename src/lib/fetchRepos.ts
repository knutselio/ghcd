import { gql, gqlPartial, QUERY_VIEWER_REPOS } from "./github";
import { buildReposQuery, MAX_REPOS, mapRepoResponse } from "./repos";
import type { RepoData, RepoResult } from "./types";

export async function fetchRepos(
  token: string,
  repos: string[],
  signal?: AbortSignal,
): Promise<Record<string, RepoResult>> {
  const batch = repos.slice(0, MAX_REPOS);
  if (batch.length === 0) return {};
  const { query, variables } = buildReposQuery(batch);
  const response = await gqlPartial<Record<string, RepoData | null>>(
    token,
    query,
    variables,
    signal,
  );
  return mapRepoResponse(batch, response);
}

/** Recently pushed repos the token can see, as lower-case owner/name. */
export async function fetchRepoSuggestions(token: string, signal?: AbortSignal): Promise<string[]> {
  const d = await gql<{ viewer: { repositories: { nodes: { nameWithOwner: string }[] } } }>(
    token,
    QUERY_VIEWER_REPOS,
    {},
    signal,
  );
  return d.viewer.repositories.nodes.map((n) => n.nameWithOwner.toLowerCase());
}
