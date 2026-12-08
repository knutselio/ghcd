export const inputClass =
  "px-3 py-2 rounded-lg border border-gh-border bg-gh-card text-gh-text-primary text-base outline-none focus:border-gh-accent focus-visible:ring-2 focus-visible:ring-gh-accent focus-visible:ring-offset-1 focus-visible:ring-offset-gh-bg";

export const sectionLabel = "text-xs text-gh-text-secondary font-medium uppercase tracking-wider";
export const sectionDivider = "border-t border-gh-border";
export const sectionClass = `${sectionDivider} px-5 pt-5 pb-5 flex flex-col gap-3`;

export const addButtonClass =
  "px-3 py-2 rounded-lg border-none cursor-pointer font-semibold text-sm transition-colors hover:opacity-90 bg-gh-accent text-white focus-visible:ring-2 focus-visible:ring-gh-accent focus-visible:ring-offset-1 focus-visible:ring-offset-gh-bg";

/** Add or remove an id from a list of toggled ids. */
export function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
