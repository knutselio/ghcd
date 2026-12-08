import { useEffect, useState } from "react";
import { fetchRepoSuggestions } from "../lib/fetchRepos";
import { parseRepoInput } from "../lib/repoInput";
import { ALL_REPO_STATS } from "../lib/repoStats";
import { MAX_REPOS } from "../lib/repos";
import type { UseSettingsReturn } from "../lib/useSettings";
import PillButton from "./PillButton";
import { addButtonClass, inputClass, sectionClass, sectionLabel, toggleId } from "./settingsStyles";
import UserChip from "./UserChip";

const MAX_SUGGESTIONS = 10;

interface RepoSettingsProps {
  settings: UseSettingsReturn;
  token: string;
  /** Whether the drawer is open; suggestions are fetched each time it opens. */
  open: boolean;
  /** Signed in with OAuth but without the `repo` scope: only public repos are visible. */
  publicOnly: boolean;
  onGrantRepoAccess: () => void;
  onRepoAdded: (repo: string) => void;
}

export default function RepoSettings({
  settings,
  token,
  open,
  publicOnly,
  onGrantRepoAccess,
  onRepoAdded,
}: RepoSettingsProps) {
  const { repos, setRepos, visibleRepoStats, setVisibleRepoStats } = settings;
  const [input, setInput] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !token) return;
    const controller = new AbortController();
    fetchRepoSuggestions(token, controller.signal)
      .then(setSuggestions)
      // Suggestions are optional: hide the block when they can't be loaded
      .catch(() => setSuggestions([]));
    return () => controller.abort();
  }, [open, token]);

  function addRepo(value: string) {
    const repo = parseRepoInput(value);
    if (!repo) {
      setHint("Enter owner/name or paste a GitHub repo URL.");
      return;
    }
    if (repos.includes(repo)) {
      setHint(`${repo} is already added.`);
      return;
    }
    if (repos.length >= MAX_REPOS) {
      setHint(`You can add up to ${MAX_REPOS} repos.`);
      return;
    }
    setRepos([...repos, repo]);
    onRepoAdded(repo);
    setInput("");
    setHint(null);
  }

  const filter = input.trim().toLowerCase();
  const shownSuggestions = suggestions
    .filter((s) => !repos.includes(s) && s.includes(filter))
    .slice(0, MAX_SUGGESTIONS);

  return (
    <>
      {/* --- Repos (dominant section) --- */}
      <div className={sectionClass}>
        <label htmlFor="repo-input" className="text-sm text-gh-text-primary font-semibold">
          Repos
        </label>
        <div className="flex gap-2">
          <input
            id="repo-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setHint(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") addRepo(input);
            }}
            placeholder="owner/name or GitHub URL"
            aria-describedby={hint ? "repo-input-hint" : undefined}
            aria-invalid={hint ? true : undefined}
            className={`${inputClass} flex-1 min-w-0`}
          />
          <button type="button" onClick={() => addRepo(input)} className={addButtonClass}>
            Add
          </button>
        </div>
        {publicOnly && (
          <div className="flex flex-col gap-1.5 p-3 rounded-lg bg-gh-badge text-[12px] text-gh-text-secondary">
            <p className="m-0 text-gh-text-primary font-medium">Showing public repos only.</p>
            <button
              type="button"
              onClick={onGrantRepoAccess}
              className="self-start text-xs font-medium text-gh-accent hover:text-gh-accent-hover cursor-pointer bg-transparent border-none p-0 rounded focus-visible:ring-2 focus-visible:ring-gh-accent"
            >
              Grant access to private repos
            </button>
            <p className="m-0">
              GitHub only offers this as its <code>repo</code> permission, which includes write
              access. GHCD only reads.
            </p>
          </div>
        )}

        {hint && (
          <p id="repo-input-hint" role="alert" className="text-[12px] text-gh-danger">
            {hint}
          </p>
        )}

        {repos.length > 0 ? (
          <div className="flex gap-2 flex-wrap pt-1">
            {repos.map((r) => (
              <UserChip
                key={r}
                username={r}
                onRemove={() => setRepos(repos.filter((x) => x !== r))}
              />
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-gh-text-secondary">
            No repos added yet. Add one above or pick a suggestion.
          </p>
        )}

        {shownSuggestions.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className={sectionLabel}>Suggestions</span>
            <div className="flex gap-1.5 flex-wrap">
              {shownSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addRepo(s)}
                  aria-label={`Add ${s}`}
                  className="px-3 py-1 rounded-full text-xs font-medium border border-dashed border-gh-border bg-transparent text-gh-text-secondary hover:text-gh-text-primary hover:border-gh-text-secondary cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-gh-accent"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* --- Display --- */}
      <div className={sectionClass}>
        <span className="text-sm text-gh-text-primary font-semibold">Display</span>
        <div className="flex flex-col gap-2">
          <span className={sectionLabel}>Visible Stats</span>
          <div className="flex gap-1.5 flex-wrap">
            {ALL_REPO_STATS.map((stat) => (
              <PillButton
                key={stat.id}
                active={visibleRepoStats.includes(stat.id)}
                onClick={() => setVisibleRepoStats(toggleId(visibleRepoStats, stat.id))}
              >
                {stat.label}
              </PillButton>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
