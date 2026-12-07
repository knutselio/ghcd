import { useCallback, useEffect, useState } from "react";
import { DEFAULT_VISIBLE_REPO_STATS } from "./repoStats";
import { DEFAULT_VISIBLE_STATS } from "./stats";
import { useLocalStorage } from "./useLocalStorage";

export interface UrlState {
  users?: string[];
  org?: string;
  from?: string;
  to?: string;
  stats?: string[];
  repos?: string[];
  repoStats?: string[];
}

const DEFAULT_FROM_DATE = `${new Date().getFullYear()}-01-01`;
const DEFAULT_TO_DATE = `${new Date().getFullYear()}-12-31`;

export function encodeState(state: UrlState): string {
  return btoa(JSON.stringify(state));
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

function sameItems(a: string[], b: string[]): boolean {
  const set = new Set(b);
  return a.length === set.size && a.every((x) => set.has(x));
}

export function decodeState(encoded: string): UrlState | null {
  try {
    const raw = JSON.parse(atob(encoded));
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const state: UrlState = {};
    if (isStringArray(raw.users)) state.users = raw.users;
    if (typeof raw.org === "string") state.org = raw.org;
    if (typeof raw.from === "string") state.from = raw.from;
    if (typeof raw.to === "string") state.to = raw.to;
    if (isStringArray(raw.stats)) state.stats = raw.stats;
    if (isStringArray(raw.repos)) state.repos = raw.repos;
    if (isStringArray(raw.repoStats)) state.repoStats = raw.repoStats;
    return Object.keys(state).length > 0 ? state : null;
  } catch {
    return null;
  }
}

function readStateFromUrl(): UrlState | null {
  const params = new URLSearchParams(window.location.search);
  const s = params.get("state");
  return s ? decodeState(s) : null;
}

export interface UseSettingsReturn {
  pat: string;
  org: string;
  fromDate: string;
  toDate: string;
  users: string[];
  visibleStats: string[];
  repos: string[];
  visibleRepoStats: string[];
  refreshInterval: number;
  setPat: (v: string) => void;
  setOrg: (v: string) => void;
  setFromDate: (v: string) => void;
  setToDate: (v: string) => void;
  setUsers: (v: string[]) => void;
  setVisibleStats: (v: string[]) => void;
  setRepos: (v: string[]) => void;
  setVisibleRepoStats: (v: string[]) => void;
  setRefreshInterval: (v: number) => void;
  hasInitialUrlState: boolean;
}

export function useSettings(): UseSettingsReturn {
  const [initial] = useState(() => readStateFromUrl());

  const [rawPat, setRawPat] = useState(() => localStorage.getItem("ghcd-pat") ?? "");
  const [rawOrg, setRawOrg] = useState(() => initial?.org ?? "");
  const [fromDate, setFromDate] = useState(() => initial?.from ?? DEFAULT_FROM_DATE);
  const [toDate, setToDate] = useState(() => initial?.to ?? DEFAULT_TO_DATE);
  const [users, setUsers] = useState<string[]>(() => initial?.users ?? []);
  const [visibleStats, setVisibleStats] = useState<string[]>(
    () => initial?.stats ?? DEFAULT_VISIBLE_STATS,
  );
  const [repos, setRepos] = useState<string[]>(() => initial?.repos ?? []);
  const [visibleRepoStats, setVisibleRepoStats] = useState<string[]>(
    () => initial?.repoStats ?? DEFAULT_VISIBLE_REPO_STATS,
  );
  const [refreshInterval, setRefreshInterval] = useLocalStorage("ghcd-refresh-interval", 0);

  const pat = rawPat.trim();
  const org = rawOrg.trim();

  const setPat = useCallback((v: string) => {
    setRawPat(v);
    localStorage.setItem("ghcd-pat", v);
  }, []);

  // Sync state to URL
  useEffect(() => {
    const state: UrlState = {};
    if (users.length > 0) state.users = users;
    if (org) state.org = org;
    if (fromDate !== DEFAULT_FROM_DATE) state.from = fromDate;
    if (toDate !== DEFAULT_TO_DATE) state.to = toDate;
    if (!sameItems(visibleStats, DEFAULT_VISIBLE_STATS)) state.stats = visibleStats;
    if (repos.length > 0) state.repos = repos;
    if (!sameItems(visibleRepoStats, DEFAULT_VISIBLE_REPO_STATS)) {
      state.repoStats = visibleRepoStats;
    }

    const url = new URL(window.location.href);
    if (Object.keys(state).length > 0) {
      url.searchParams.set("state", encodeState(state));
    } else {
      url.searchParams.delete("state");
    }
    window.history.replaceState(null, "", url.toString());
  }, [users, org, fromDate, toDate, visibleStats, repos, visibleRepoStats]);

  return {
    pat,
    org,
    fromDate,
    toDate,
    users,
    visibleStats,
    repos,
    visibleRepoStats,
    refreshInterval,
    setPat,
    setOrg: setRawOrg,
    setFromDate,
    setToDate,
    setUsers,
    setVisibleStats,
    setRepos,
    setVisibleRepoStats,
    setRefreshInterval,
    hasInitialUrlState: initial !== null,
  };
}
