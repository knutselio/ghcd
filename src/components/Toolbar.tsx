import { usePostHog } from "@posthog/react";
import { analyticsEvents, captureAnalyticsEvent } from "../lib/analytics";
import type { FetchAllOptions } from "../lib/useContributions";
import { useTheme } from "../lib/useTheme";
import { VIEWS, type View } from "../lib/useView";
import ExportButton from "./ExportButton";

interface ToolbarProps {
  view: View;
  onViewChange: (view: View) => void;
  onFetch: (options?: FetchAllOptions) => void;
  isFetching: boolean;
  userCount: number;
  repoCount: number;
  onOpenSettings: () => void;
}

export default function Toolbar({
  view,
  onViewChange,
  onFetch,
  isFetching,
  userCount,
  repoCount,
  onOpenSettings,
}: ToolbarProps) {
  const posthog = usePostHog();
  const { theme, cycleTheme } = useTheme();

  function handleThemeChange() {
    const nextTheme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";

    captureAnalyticsEvent(posthog, analyticsEvents.themeChanged, {
      from_theme: theme,
      to_theme: nextTheme,
    });
    cycleTheme();
  }

  // The settings badge counts what the current view is configured with
  const itemCount = view === "repos" ? repoCount : userCount;
  const itemNoun = view === "repos" ? "repo" : "user";

  return (
    <nav
      aria-label="Toolbar"
      className="sticky top-0 z-10 bg-gh-card border-b border-gh-border px-4 sm:px-6 py-3 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-6 flex items-center gap-2 sm:gap-3"
    >
      <h1 className="hidden sm:block text-lg font-bold shrink-0">GHCD</h1>

      <fieldset className="flex p-0.5 m-0 min-w-0 border-0 rounded-lg bg-gh-badge mr-auto">
        <legend className="sr-only">View</legend>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => onViewChange(v.id)}
            className={`px-2.5 sm:px-3 py-1 rounded-md border-none text-sm font-medium cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-gh-accent ${
              view === v.id
                ? "bg-gh-card text-gh-text-primary shadow-sm"
                : "bg-transparent text-gh-text-secondary hover:text-gh-text-primary"
            }`}
          >
            {v.label}
          </button>
        ))}
      </fieldset>

      <button
        type="button"
        onClick={() => onFetch({ trigger: "manual" })}
        disabled={isFetching}
        aria-busy={isFetching}
        className={`p-2 sm:px-4 sm:py-2 rounded-lg border-none cursor-pointer font-semibold text-sm transition-opacity bg-gh-accent text-white shrink-0 ${
          isFetching ? "opacity-40 cursor-not-allowed" : "hover:opacity-85"
        }`}
      >
        {/* Icon only on narrow screens so the toolbar fits a phone */}
        <svg {...svgProps} className="sm:hidden" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
        <span className="sr-only sm:not-sr-only">{isFetching ? "Refreshing..." : "Refresh"}</span>
        <kbd className="sr-only">R</kbd>
      </button>

      <ExportButton elementSelector="#dashboard" userCount={userCount} />

      {/* Theme toggle: system → light → dark → system */}
      <button
        type="button"
        onClick={handleThemeChange}
        className="p-2 rounded-lg bg-gh-badge text-gh-text-secondary hover:text-gh-text-primary transition-colors cursor-pointer border-none shrink-0"
        aria-label={`Change theme (currently ${theme})`}
      >
        <ThemeIcon theme={theme} />
      </button>

      {/* Settings gear */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="relative p-2 rounded-lg bg-gh-badge text-gh-text-secondary hover:text-gh-text-primary transition-colors cursor-pointer border-none shrink-0"
        aria-label={
          itemCount > 0
            ? `Settings (${itemCount} ${itemNoun}${itemCount === 1 ? "" : "s"} configured), press S`
            : "Settings, press S"
        }
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        {/* User count badge */}
        {itemCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-gh-accent text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {itemCount}
          </span>
        )}
      </button>
    </nav>
  );
}

const svgProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function ThemeIcon({ theme }: { theme: "light" | "dark" | "system" }) {
  if (theme === "light") {
    return (
      <svg {...svgProps} aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  if (theme === "dark") {
    return (
      <svg {...svgProps} aria-hidden="true">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  return (
    <svg {...svgProps} aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}
