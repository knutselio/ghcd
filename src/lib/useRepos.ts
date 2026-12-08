import { usePostHog } from "@posthog/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { analyticsEvents, captureAnalyticsEvent } from "./analytics";
import { fetchRepos } from "./fetchRepos";
import { useToast } from "./ToastContext";
import type { RepoResult } from "./types";
import {
  AUTO_LOAD_DELAY_MS,
  type FetchAllOptions,
  type FetchValidationError,
} from "./useContributions";

interface UseReposParams {
  token: string;
  repos: string[];
  refreshInterval: number;
  /** Whether Repos is the current view; only the current view fetches by itself. */
  active: boolean;
}

export interface UseReposReturn {
  results: Record<string, RepoResult>;
  fetchedAt: Date | null;
  isFetching: boolean;
  fetchAll: (options?: FetchAllOptions) => Promise<FetchValidationError | undefined>;
  fetchRepo: (repo: string) => Promise<void>;
}

export function useRepos({
  token,
  repos,
  refreshInterval,
  active,
}: UseReposParams): UseReposReturn {
  const [results, setResults] = useState<Record<string, RepoResult>>({});
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const { addToast } = useToast();
  const abortRef = useRef<AbortController | null>(null);
  // In-flight single-repo fetches; aborted when fetchAll starts so they can't overwrite it
  const repoAbortRefs = useRef(new Set<AbortController>());
  // Token of the last fetch; the view loads by itself when the token is new (see below)
  const fetchedWith = useRef<string | null>(null);
  const mountToken = useRef(token);
  const posthog = usePostHog();

  const fetchAll = useCallback(
    async (options?: FetchAllOptions) => {
      if (!token) {
        addToast(
          "error",
          "No authentication configured. Sign in with GitHub or add a Personal Access Token in settings.",
        );
        return "missing-pat" as const;
      }
      if (!repos.length) {
        addToast("error", "No repos configured. Open settings to add repos.");
        return "missing-repos" as const;
      }

      fetchedWith.current = token;
      abortRef.current?.abort();
      for (const c of repoAbortRefs.current) c.abort();
      repoAbortRefs.current.clear();
      const controller = new AbortController();
      abortRef.current = controller;
      const { signal } = controller;
      const trigger = options?.trigger ?? "manual";

      setIsFetching(true);
      // Mark repos as loading, keeping previous data so cards don't flash
      setResults((prev) => {
        const next: Record<string, RepoResult> = {};
        for (const r of repos) next[r] = { ...prev[r], loading: true };
        return next;
      });

      let batch: Record<string, RepoResult>;
      try {
        batch = await fetchRepos(token, repos, signal);
      } catch (e) {
        if (signal.aborted) return;
        // The whole request failed (network, bad token): every card shows the reason
        const error = (e as Error).message;
        batch = Object.fromEntries(repos.map((r) => [r, { error }]));
      }
      if (signal.aborted) return;

      const errorCount = Object.values(batch).filter((r) => r.error).length;
      // Merge so a repo added (and fetched by fetchRepo) while this ran keeps its result
      setResults((prev) => ({ ...prev, ...batch }));
      setFetchedAt(new Date());
      setIsFetching(false);

      requestAnimationFrame(() => {
        if (signal.aborted) return;
        const properties = {
          error_count: errorCount,
          repo_count: repos.length,
          trigger,
          view: "repos",
        };
        if (errorCount > 0) {
          captureAnalyticsEvent(posthog, analyticsEvents.dashboardFetchFailed, properties);
          addToast(
            "error",
            `Failed to fetch ${errorCount} repo${errorCount > 1 ? "s" : ""}. Check the cards for details.`,
          );
        } else {
          captureAnalyticsEvent(posthog, analyticsEvents.dashboardFetchSucceeded, properties);
          if (trigger !== "auto-refresh") {
            addToast("success", `Fetched ${repos.length} repo${repos.length > 1 ? "s" : ""}.`);
          }
        }
      });
    },
    [addToast, posthog, repos, token],
  );

  const fetchRepo = useCallback(
    async (repo: string) => {
      if (!token) return;
      fetchedWith.current = token;
      const controller = new AbortController();
      const { signal } = controller;
      repoAbortRefs.current.add(controller);

      setResults((prev) => ({ ...prev, [repo]: { ...prev[repo], loading: true } }));

      try {
        const batch = await fetchRepos(token, [repo], signal);
        if (signal.aborted) return;
        setResults((prev) => ({ ...prev, ...batch }));
      } catch (e) {
        if (signal.aborted) return;
        setResults((prev) => ({ ...prev, [repo]: { error: (e as Error).message } }));
      } finally {
        repoAbortRefs.current.delete(controller);
      }
    },
    [token],
  );

  // Same rule as People: fetch by itself once the view is current, has repos, and nothing
  // was fetched with this token yet. A token that changed after mount waits a moment.
  useEffect(() => {
    if (!active || !token || repos.length === 0 || fetchedWith.current === token) return;
    const delay = token === mountToken.current ? 0 : AUTO_LOAD_DELAY_MS;
    const id = setTimeout(() => {
      if (fetchedWith.current !== token) fetchAll({ trigger: "auto-load" });
    }, delay);
    return () => clearTimeout(id);
  }, [active, token, repos.length, fetchAll]);

  useEffect(() => {
    if (!active || refreshInterval === 0 || !token || !repos.length) return;
    const id = setInterval(() => {
      if (!document.hidden) fetchAll({ trigger: "auto-refresh" });
    }, refreshInterval * 1000);
    return () => clearInterval(id);
  }, [active, refreshInterval, token, repos, fetchAll]);

  return { results, fetchedAt, isFetching, fetchAll, fetchRepo };
}
