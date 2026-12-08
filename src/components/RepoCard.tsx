import { ALL_REPO_STATS } from "../lib/repoStats";
import { timeAgo } from "../lib/timeAgo";
import type { CheckState, RepoResult } from "../lib/types";

const CI_STYLES: Record<CheckState | "NONE", { label: string; text: string; border: string }> = {
  SUCCESS: { label: "Passing", text: "text-gh-success", border: "border-gh-success" },
  FAILURE: { label: "Failing", text: "text-gh-danger", border: "border-gh-danger" },
  ERROR: { label: "Error", text: "text-gh-danger", border: "border-gh-danger" },
  PENDING: { label: "Running", text: "text-gh-warning", border: "border-gh-warning" },
  EXPECTED: { label: "Waiting", text: "text-gh-warning", border: "border-gh-warning" },
  NONE: { label: "No checks", text: "text-gh-text-secondary", border: "border-gh-border" },
};

const linkProps = { target: "_blank", rel: "noopener noreferrer" } as const;

const tagClass =
  "px-1.5 py-0.5 rounded-full border border-gh-border text-[10px] font-medium text-gh-text-secondary shrink-0";

interface RepoCardProps {
  repo: string;
  result: RepoResult;
  visibleStats: string[];
}

export default function RepoCard({ repo, result, visibleStats }: RepoCardProps) {
  const { data } = result;

  if (!data) {
    return (
      <article className="bg-gh-card border border-gh-border rounded-xl px-5 py-4 w-full">
        <h2 className="font-semibold text-[15px] m-0 mb-3 break-all">{repo}</h2>
        {result.error ? (
          <p role="alert" className="text-gh-danger text-[13px] m-0">
            {result.error}
          </p>
        ) : !result.loading ? (
          <p className="text-gh-text-secondary text-[13px] m-0">Not loaded yet.</p>
        ) : (
          <div className="animate-pulse flex flex-col gap-3" aria-hidden="true">
            <div className="h-3 w-3/4 bg-gh-badge/50 rounded" />
            <div className="h-3 w-1/2 bg-gh-badge/50 rounded" />
            <div className="h-14 bg-gh-badge/50 rounded-lg" />
          </div>
        )}
      </article>
    );
  }

  const branch = data.defaultBranchRef;
  const commit = branch?.target;
  const ci = CI_STYLES[commit?.statusCheckRollup?.state ?? "NONE"];
  const actionsUrl = branch
    ? `${data.url}/actions?query=${encodeURIComponent(`branch:${branch.name}`)}`
    : `${data.url}/actions`;
  const stats = ALL_REPO_STATS.filter((s) => visibleStats.includes(s.id));

  return (
    <article
      className={`bg-gh-card border rounded-xl px-5 py-4 w-full flex flex-col gap-3 ${ci.border}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <h2 className="font-semibold text-[15px] m-0 min-w-0 break-all">
            <a href={data.url} {...linkProps} className="text-gh-text-primary hover:underline">
              <span className="font-normal text-gh-text-secondary">{data.owner.login}/</span>
              {data.name}
            </a>
          </h2>
          {data.isPrivate && <span className={tagClass}>Private</span>}
          {data.isArchived && <span className={tagClass}>Archived</span>}
        </div>
        <a
          href={actionsUrl}
          {...linkProps}
          className={`flex items-center gap-1.5 text-xs font-semibold shrink-0 hover:underline ${ci.text}`}
        >
          <span className="w-2 h-2 rounded-full bg-current" aria-hidden="true" />
          {ci.label}
        </a>
      </div>

      {data.description && (
        <p className="text-sm text-gh-text-secondary m-0 line-clamp-2">{data.description}</p>
      )}

      {/* Last commit on the default branch */}
      <p className="text-xs text-gh-text-secondary m-0 truncate">
        {branch && commit ? (
          <>
            {branch.name} &middot;{" "}
            <a
              href={commit.url}
              {...linkProps}
              title={commit.messageHeadline}
              className="text-gh-text-primary hover:underline"
            >
              <span className="font-mono">{commit.abbreviatedOid}</span> {commit.messageHeadline}
            </a>{" "}
            &middot; <time dateTime={commit.committedDate}>{timeAgo(commit.committedDate)}</time>
          </>
        ) : (
          "No commits yet"
        )}
      </p>

      {/* Stats: each tile links to its GitHub page */}
      {stats.length > 0 && (
        <ul className="flex gap-2 m-0 p-0 list-none" aria-label="Repository statistics">
          {stats.map((s) => {
            const value = s.getValue(data);
            const release = s.id === "release" ? data.latestRelease : null;
            return (
              <li key={s.id} className="flex-1 min-w-0">
                <a
                  href={`${data.url}/${s.path}`}
                  {...linkProps}
                  aria-label={`${s.label}: ${value}${release?.publishedAt ? `, ${timeAgo(release.publishedAt)}` : ""}`}
                  className="flex flex-col items-center px-2 py-2 rounded-lg bg-gh-badge hover:bg-gh-border transition-colors text-gh-text-primary no-underline"
                >
                  <span
                    className={`font-bold truncate max-w-full ${typeof value === "number" ? "text-xl" : "text-base leading-7"}`}
                  >
                    {value}
                  </span>
                  <span className="text-[11px] text-gh-text-secondary truncate max-w-full">
                    {release?.publishedAt ? (
                      <time dateTime={release.publishedAt}>{timeAgo(release.publishedAt)}</time>
                    ) : (
                      s.label
                    )}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}

      {/* Footer links */}
      <div className="flex gap-3 text-xs font-medium mt-auto">
        <a href={data.url} {...linkProps} className="text-gh-accent hover:text-gh-accent-hover">
          Code
        </a>
        <a
          href={`${data.url}/pulls`}
          {...linkProps}
          className="text-gh-accent hover:text-gh-accent-hover"
        >
          Pull requests
        </a>
        <a href={actionsUrl} {...linkProps} className="text-gh-accent hover:text-gh-accent-hover">
          Actions
        </a>
      </div>
    </article>
  );
}
