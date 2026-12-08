import { usePostHog } from "@posthog/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { analyticsEvents, captureAnalyticsEvent } from "./analytics";
import {
  fetchPreviousPeriodTotal,
  fetchUserContributions,
  getPeriodRange,
  resolveOrgId,
} from "./fetchContributions";
import { useToast } from "./ToastContext";
import type { UserResult } from "./types";
import { useSortedUsers } from "./useSortedUsers";

interface UseContributionsParams {
  pat: string;
  org: string;
  fromDate: string;
  toDate: string;
  users: string[];
  refreshInterval: number;
  /** Whether People is the current view; only the current view fetches by itself. */
  active: boolean;
}

/** How long auto-load waits after the token changes (e.g. while a PAT is typed). */
export const AUTO_LOAD_DELAY_MS = 500;

export type FetchValidationError = "missing-pat" | "missing-users" | "missing-repos";
export type FetchTrigger = "auto-load" | "auto-refresh" | "date-preset" | "manual" | "shortcut";

export interface FetchAllOptions {
  from?: string;
  to?: string;
  trigger?: FetchTrigger;
}

export interface UseContributionsReturn {
  results: Record<string, UserResult>;
  isFetching: boolean;
  sortedUsers: string[];
  fetchAll: (options?: FetchAllOptions) => Promise<FetchValidationError | undefined>;
  fetchUser: (username: string) => Promise<void>;
}

export function useContributions({
  pat,
  org,
  fromDate,
  toDate,
  users,
  refreshInterval,
  active,
}: UseContributionsParams): UseContributionsReturn {
  const [results, setResults] = useState<Record<string, UserResult>>({});
  const [isFetching, setIsFetching] = useState(false);
  const { addToast } = useToast();
  const abortRef = useRef<AbortController | null>(null);
  // In-flight single-user fetches; aborted when fetchAll starts so they can't overwrite it
  const userAbortRefs = useRef(new Set<AbortController>());
  // Token of the last fetch; the view loads by itself when the token is new (see below)
  const fetchedWith = useRef<string | null>(null);
  const mountToken = useRef(pat);
  const posthog = usePostHog();

  const sortedUsers = useSortedUsers(users, results);

  const fetchAll = useCallback(
    async (options?: FetchAllOptions) => {
      if (!pat) {
        addToast(
          "error",
          "No authentication configured. Sign in with GitHub or add a Personal Access Token in settings.",
        );
        return "missing-pat" as const;
      }
      if (!users.length) {
        addToast("error", "No users configured. Open settings to add usernames.");
        return "missing-users" as const;
      }

      fetchedWith.current = pat;
      // Abort any in-flight request before starting a new one
      abortRef.current?.abort();
      for (const c of userAbortRefs.current) c.abort();
      userAbortRefs.current.clear();
      const controller = new AbortController();
      abortRef.current = controller;
      const { signal } = controller;
      const trigger = options?.trigger ?? "manual";

      const { from, to, prevFrom, prevTo, periodDays } = getPeriodRange(
        options?.from ?? fromDate,
        options?.to ?? toDate,
      );

      setIsFetching(true);

      // Set all users to loading, preserving previous data so cards don't flash
      setResults((prev) => {
        const next: Record<string, UserResult> = {};
        for (const u of users) {
          next[u] = { ...prev[u], loading: true };
        }
        return next;
      });

      // Resolve org ID
      let orgId: string | null = null;
      if (org) {
        orgId = await resolveOrgId(pat, org, signal);
        if (signal.aborted) return;
        if (!orgId) {
          addToast("warning", `Could not resolve org "${org}". Fetching without org filter.`);
        }
      }

      // Fetch all users in parallel, then apply results in a single batch
      // so cards and badges transition from skeleton to data simultaneously
      let errorCount = 0;
      const settled = await Promise.allSettled(
        users.map(async (user) => {
          const [data, previousPeriodTotal] = await Promise.all([
            fetchUserContributions(pat, user, { orgId, from, to }, signal),
            fetchPreviousPeriodTotal(pat, user, { orgId, from: prevFrom, to: prevTo }, signal),
          ]);
          return { user, data, previousPeriodTotal };
        }),
      );

      if (signal.aborted) return;

      const batch: Record<string, UserResult> = {};
      for (let i = 0; i < users.length; i++) {
        const result = settled[i];
        if (result.status === "fulfilled") {
          const { data, previousPeriodTotal } = result.value;
          batch[users[i]] = { data, previousPeriodTotal, periodDays };
        } else {
          errorCount++;
          batch[users[i]] = { error: result.reason?.message ?? String(result.reason) };
        }
      }
      setResults((prev) => ({ ...prev, ...batch }));
      setIsFetching(false);

      // Defer toast so the card transitions settle before triggering another render
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        if (errorCount > 0) {
          captureAnalyticsEvent(posthog, analyticsEvents.dashboardFetchFailed, {
            error_count: errorCount,
            has_org: Boolean(org),
            period_days: periodDays,
            success_count: users.length - errorCount,
            trigger,
            user_count: users.length,
            view: "people",
          });
          addToast(
            "error",
            `Failed to fetch data for ${errorCount} user${errorCount > 1 ? "s" : ""}. Check the cards for details.`,
          );
        } else {
          captureAnalyticsEvent(posthog, analyticsEvents.dashboardFetchSucceeded, {
            has_org: Boolean(org),
            period_days: periodDays,
            trigger,
            user_count: users.length,
            view: "people",
          });
          // Auto refresh stays quiet on success; errors still toast
          if (trigger !== "auto-refresh") {
            addToast(
              "success",
              `Fetched contributions for ${users.length} user${users.length > 1 ? "s" : ""}.`,
            );
          }
        }
      });
    },
    [addToast, fromDate, org, pat, posthog, toDate, users],
  );

  const fetchUser = useCallback(
    async (username: string) => {
      if (!pat) return;
      fetchedWith.current = pat;

      const { from, to, prevFrom, prevTo, periodDays } = getPeriodRange(fromDate, toDate);
      const controller = new AbortController();
      const { signal } = controller;
      userAbortRefs.current.add(controller);

      setResults((prev) => ({ ...prev, [username]: { ...prev[username], loading: true } }));

      try {
        const orgId = org ? await resolveOrgId(pat, org, signal) : null;
        const [data, previousPeriodTotal] = await Promise.all([
          fetchUserContributions(pat, username, { orgId, from, to }, signal),
          fetchPreviousPeriodTotal(pat, username, { orgId, from: prevFrom, to: prevTo }, signal),
        ]);
        if (signal.aborted) return;
        setResults((prev) => ({ ...prev, [username]: { data, previousPeriodTotal, periodDays } }));
      } catch (e) {
        if (signal.aborted) return;
        setResults((prev) => ({
          ...prev,
          [username]: { error: (e as Error).message },
        }));
      } finally {
        userAbortRefs.current.delete(controller);
      }
    },
    [pat, org, fromDate, toDate],
  );

  // Fetch by itself once the view is current, has users, and nothing was fetched with this
  // token yet. Covers page load, the first switch to People, finishing sign-in and a typed
  // PAT. A token that changed after mount waits AUTO_LOAD_DELAY_MS, so typing a PAT fetches
  // once when typing stops instead of on every keystroke. fetchAll and fetchUser record the
  // token before their first await, so adding the first user doesn't fetch twice.
  useEffect(() => {
    if (!active || !pat || users.length === 0 || fetchedWith.current === pat) return;
    const delay = pat === mountToken.current ? 0 : AUTO_LOAD_DELAY_MS;
    const id = setTimeout(() => {
      if (fetchedWith.current !== pat) fetchAll({ trigger: "auto-load" });
    }, delay);
    return () => clearTimeout(id);
  }, [active, pat, users.length, fetchAll]);

  // Auto-refresh on interval, only for the current view and while the tab is visible
  useEffect(() => {
    if (!active || refreshInterval === 0 || !pat || !users.length) return;
    const id = setInterval(() => {
      if (!document.hidden) fetchAll({ trigger: "auto-refresh" });
    }, refreshInterval * 1000);
    return () => clearInterval(id);
  }, [active, refreshInterval, pat, users, fetchAll]);

  return { results, isFetching, sortedUsers, fetchAll, fetchUser };
}
