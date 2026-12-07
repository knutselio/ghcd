import { useDialogBehavior } from "../lib/useDialogBehavior";
import type { UseSettingsReturn } from "../lib/useSettings";
import type { View } from "../lib/useView";
import AuthSection from "./AuthSection";
import PeopleSettings from "./PeopleSettings";
import PillButton from "./PillButton";
import RepoSettings from "./RepoSettings";
import { sectionClass, sectionLabel } from "./settingsStyles";

const REFRESH_OPTIONS = [
  { value: 0, label: "Off" },
  { value: 60, label: "1 min" },
  { value: 120, label: "2 min" },
  { value: 300, label: "5 min" },
  { value: 900, label: "15 min" },
  { value: 1800, label: "30 min" },
];

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: UseSettingsReturn;
  token: string;
  authMethod: "oauth" | "pat" | "none";
  isAuthenticating: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  hasRepoAccess: boolean;
  onGrantRepoAccess: () => void;
  view: View;
  onUserAdded: (username: string) => void;
  onRepoAdded: (repo: string) => void;
}

export default function SettingsDrawer({
  open,
  onClose,
  settings,
  token,
  authMethod,
  isAuthenticating,
  authError,
  onSignIn,
  onSignOut,
  hasRepoAccess,
  onGrantRepoAccess,
  view,
  onUserAdded,
  onRepoAdded,
}: SettingsDrawerProps) {
  const { pat, setPat, refreshInterval, setRefreshInterval } = settings;
  const { containerRef, handleKeyDown } = useDialogBehavior({ open, onClose });

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        className={`fixed inset-0 z-20 transition-opacity duration-200 w-full h-full border-none ${
          open
            ? "bg-black/50 cursor-pointer pointer-events-auto"
            : "bg-transparent pointer-events-none"
        }`}
        tabIndex={-1}
        onClick={onClose}
        aria-label="Close settings"
      />

      {/* Drawer — full screen on mobile, 340px sidebar on sm+ */}
      <aside
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        inert={!open}
        aria-label="Settings"
        onKeyDown={open ? handleKeyDown : undefined}
        className={`ph-no-capture fixed top-0 right-0 h-full w-full sm:w-[340px] bg-gh-bg border-l border-gh-border z-30 transform transition-transform duration-200 flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gh-border shrink-0">
          <h2 className="text-base font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="bg-transparent border-none text-gh-text-secondary hover:text-gh-text-primary cursor-pointer leading-none p-1 focus-visible:ring-2 focus-visible:ring-gh-accent rounded"
          >
            <svg
              role="img"
              aria-label="Close"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col overflow-y-auto flex-1">
          {/* --- Group 1: Authentication --- */}
          <div className="px-5 pt-5 pb-4 flex flex-col gap-2">
            <span className={sectionLabel}>Authentication</span>
            <AuthSection
              authMethod={authMethod}
              isAuthenticating={isAuthenticating}
              authError={authError}
              pat={pat}
              setPat={setPat}
              onSignIn={onSignIn}
              onSignOut={onSignOut}
            />
          </div>

          {!token && (
            <p className="px-5 pb-5 text-[12px] text-gh-text-secondary text-center">
              Sign in to configure your dashboard.
            </p>
          )}

          {token && (
            <>
              {view === "repos" ? (
                <RepoSettings
                  settings={settings}
                  token={token}
                  open={open}
                  publicOnly={authMethod === "oauth" && !hasRepoAccess}
                  onGrantRepoAccess={onGrantRepoAccess}
                  onRepoAdded={onRepoAdded}
                />
              ) : (
                <PeopleSettings settings={settings} token={token} onUserAdded={onUserAdded} />
              )}

              {/* --- Shared by both views --- */}
              <div className={sectionClass}>
                <span className="text-sm text-gh-text-primary font-semibold">General</span>
                <div className="flex flex-col gap-2">
                  <span className={sectionLabel}>Auto Refresh</span>
                  <div className="flex gap-1.5 flex-wrap">
                    {REFRESH_OPTIONS.map((opt) => (
                      <PillButton
                        key={opt.value}
                        active={refreshInterval === opt.value}
                        onClick={() => setRefreshInterval(opt.value)}
                      >
                        {opt.label}
                      </PillButton>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
