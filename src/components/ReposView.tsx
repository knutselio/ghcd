import { MAX_REPOS, summarizeRepos } from "../lib/repos";
import type { RepoResult } from "../lib/types";
import RepoCard from "./RepoCard";

interface ReposViewProps {
  repos: string[];
  results: Record<string, RepoResult>;
  fetchedAt: Date | null;
  visibleStats: string[];
  onOpenSettings: () => void;
}

export default function ReposView({
  repos,
  results,
  fetchedAt,
  visibleStats,
  onOpenSettings,
}: ReposViewProps) {
  const shown = repos.slice(0, MAX_REPOS);
  // Only count repos that are still configured; results can hold removed ones
  const { openPrs, failingCi } = summarizeRepos(
    Object.fromEntries(shown.map((r) => [r, results[r] ?? {}])),
  );

  if (repos.length === 0) {
    return (
      <div id="dashboard">
        <div
          role="status"
          className="flex flex-col items-center justify-center py-24 text-gh-text-secondary"
        >
          <p className="text-base mb-2">No repos configured</p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-gh-accent hover:text-gh-accent-hover cursor-pointer bg-transparent border-none text-sm font-medium"
          >
            Open settings to add repos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="dashboard">
      <p className="text-gh-text-secondary text-sm mb-4">
        <span className="text-gh-text-primary font-medium">
          {openPrs} open PR{openPrs === 1 ? "" : "s"}
        </span>
        {" · "}
        {failingCi > 0 ? (
          <span className="text-gh-danger font-medium">
            {failingCi} repo{failingCi === 1 ? "" : "s"} with failing CI
          </span>
        ) : (
          "no failing CI"
        )}
        {fetchedAt && (
          <>
            {" · updated "}
            <time dateTime={fetchedAt.toISOString()}>
              {fetchedAt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </time>
          </>
        )}
      </p>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((repo) => (
          <RepoCard
            key={repo}
            repo={repo}
            result={results[repo] ?? {}}
            visibleStats={visibleStats}
          />
        ))}
      </div>
    </div>
  );
}
