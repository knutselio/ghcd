const OWNER = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const NAME = /^[a-z0-9._-]+$/;

/**
 * Normalise what a user types or pastes into `owner/name` (lower case).
 * Accepts `owner/name` and github.com URLs that point anywhere inside a repo.
 * Returns null when the input isn't a repo reference.
 */
export function parseRepoInput(input: string): string | null {
  let s = input.trim().toLowerCase();
  const isUrl = /^(https?:\/\/)?(www\.)?github\.com\//.test(s);
  if (isUrl) {
    s = s.replace(/^(https?:\/\/)?(www\.)?github\.com\//, "").replace(/[?#].*$/, "");
  } else if (s.includes("://")) {
    return null;
  }

  const parts = s.split("/").filter(Boolean);
  if (parts.length < 2 || (!isUrl && parts.length > 2)) return null;

  const owner = parts[0];
  const name = parts[1].replace(/\.git$/, "");
  if (!OWNER.test(owner) || !NAME.test(name) || name === "." || name === "..") return null;
  return `${owner}/${name}`;
}

/** Normalise a stored repo list (e.g. from a shared link): drop invalid entries and duplicates. */
export function normalizeRepoList(list: string[]): string[] {
  const repos = list.map(parseRepoInput).filter((r): r is string => r !== null);
  return [...new Set(repos)];
}
