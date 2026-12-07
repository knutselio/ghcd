import { useCallback, useState } from "react";

export type View = "people" | "repos";

export const VIEWS: { id: View; label: string }[] = [
  { id: "people", label: "People" },
  { id: "repos", label: "Repos" },
];

function readViewFromUrl(): View {
  return new URLSearchParams(window.location.search).get("view") === "repos" ? "repos" : "people";
}

/** The current view, kept in `?view=` (left out for the default, people). */
export function useView() {
  const [view, setViewState] = useState<View>(readViewFromUrl);

  const setView = useCallback((next: View) => {
    setViewState(next);
    const url = new URL(window.location.href);
    if (next === "people") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", next);
    }
    window.history.replaceState(null, "", url.toString());
  }, []);

  return { view, setView };
}
