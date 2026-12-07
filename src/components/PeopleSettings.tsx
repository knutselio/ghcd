import { usePostHog } from "@posthog/react";
import { useState } from "react";
import { analyticsEvents, captureAnalyticsEvent } from "../lib/analytics";
import { fetchOrgMembers } from "../lib/github";
import { ALL_STATS } from "../lib/stats";
import { useToast } from "../lib/ToastContext";
import type { UseSettingsReturn } from "../lib/useSettings";
import PillButton from "./PillButton";
import { addButtonClass, inputClass, sectionClass, sectionLabel, toggleId } from "./settingsStyles";
import UserChip from "./UserChip";

interface PeopleSettingsProps {
  settings: UseSettingsReturn;
  token: string;
  onUserAdded: (username: string) => void;
}

export default function PeopleSettings({ settings, token, onUserAdded }: PeopleSettingsProps) {
  const { org, setOrg, users, setUsers, visibleStats, setVisibleStats } = settings;
  const { addToast } = useToast();
  const posthog = usePostHog();
  const [userInput, setUserInput] = useState("");
  const [importingOrg, setImportingOrg] = useState(false);

  function addUser() {
    const u = userInput.trim().toLowerCase();
    if (u && !users.includes(u)) {
      setUsers([...users, u]);
      onUserAdded(u);
    }
    setUserInput("");
  }

  function removeUser(username: string) {
    setUsers(users.filter((x) => x !== username));
  }

  async function importOrgMembers() {
    if (!token || !org) return;
    setImportingOrg(true);
    try {
      const members = await fetchOrgMembers(token, org);
      const newUsers = members.filter((m) => !users.includes(m));
      if (newUsers.length > 0) {
        setUsers([...users, ...newUsers]);
        for (const u of newUsers) onUserAdded(u);
      }
      captureAnalyticsEvent(posthog, analyticsEvents.orgImportCompleted, {
        imported_count: newUsers.length,
        total_user_count: users.length + newUsers.length,
      });
    } catch (e) {
      addToast("error", `Failed to import org members: ${(e as Error).message}`);
    } finally {
      setImportingOrg(false);
    }
  }

  return (
    <>
      {/* --- Users (dominant section) --- */}
      <div className={sectionClass}>
        <label htmlFor="user-input" className="text-sm text-gh-text-primary font-semibold">
          Users
        </label>
        <div className="flex gap-2">
          <input
            id="user-input"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addUser();
            }}
            placeholder="Add username..."
            className={`${inputClass} flex-1`}
          />
          <button type="button" onClick={addUser} className={addButtonClass}>
            Add
          </button>
        </div>

        {users.length > 0 && (
          <div className="flex gap-2 flex-wrap pt-1">
            {users.map((u) => (
              <UserChip key={u} username={u} onRemove={() => removeUser(u)} />
            ))}
          </div>
        )}
        {users.length === 0 && (
          <p className="text-[12px] text-gh-text-secondary">
            No users added yet. Add GitHub usernames above.
          </p>
        )}

        {/* Organization */}
        <div className="flex flex-col gap-2">
          <label htmlFor="org-input" className={sectionLabel}>
            Organization
          </label>
          <input
            id="org-input"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder="Optional — filter by org"
            className={`${inputClass} w-full`}
          />
        </div>

        {org && token && (
          <button
            type="button"
            onClick={importOrgMembers}
            disabled={importingOrg}
            className={`text-xs font-medium transition-colors cursor-pointer bg-transparent border-none p-0 rounded focus-visible:ring-2 focus-visible:ring-gh-accent ${
              importingOrg
                ? "text-gh-text-secondary opacity-50"
                : "text-gh-accent hover:text-gh-accent-hover"
            }`}
          >
            {importingOrg ? "Importing..." : `Import members from ${org}`}
          </button>
        )}
      </div>

      {/* --- Display --- */}
      <div className={sectionClass}>
        <span className="text-sm text-gh-text-primary font-semibold">Display</span>
        <div className="flex flex-col gap-2">
          <span className={sectionLabel}>Visible Stats</span>
          <div className="flex gap-1.5 flex-wrap">
            {ALL_STATS.map((stat) => (
              <PillButton
                key={stat.id}
                active={visibleStats.includes(stat.id)}
                onClick={() => setVisibleStats(toggleId(visibleStats, stat.id))}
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
