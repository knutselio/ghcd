# AGENTS.md

## Project

GHCD (GitHub Contributions Dashboard) — a React SPA with two views: **People** compares GitHub contribution heatmaps and stats for multiple users side by side, and **Repos** shows an overview of selected repositories (open PRs, issues, branches, latest release, CI). Deployed to GitHub Pages at ghcd.io.

## Stack

- **Runtime/package manager:** Bun (not npm/yarn)
- **Framework:** React 19 + TypeScript
- **Build:** Vite (base path `/`)
- **Styling:** Tailwind CSS 3 with CSS custom properties for theme colors
- **Linting/formatting:** Biome (single tool, replaces ESLint + Prettier)
- **CI:** GitHub Actions (lint, typecheck, test, build)

## Commands

```sh
bun install            # install dependencies
bun run dev            # start dev server
bun run build          # typecheck + production build
bun run lint           # biome check (lint + format)
bun run lint:fix       # auto-fix lint + format issues
bun run format         # format only
bun run test           # run unit tests (vitest)
```

## Architecture

- `src/App.tsx` — root component; wires settings, auth and the current view to the data hooks and components
- `src/components/` — UI components (Toolbar, SettingsDrawer with PeopleSettings/RepoSettings, ContributionCard, RepoCard, ReposView, Heatmap, StatsBar, UserDetailModal, etc.)
- `src/lib/` — logic modules (github API, types, badges, streaks, stats, repo stats, repos query, date presets, theme, toast context) and hooks (`useSettings`, `useAuth`, `useView`, `useContributions`, `useRepos`)
- `public/` — static assets (favicon)
- Data flows from GitHub's GraphQL API → App state → components. No backend; PAT is stored in localStorage.

## Key patterns

- **Toasts:** use `useToast()` from `src/lib/ToastContext.tsx` (context provider, not a standalone hook)
- **Theme:** `useTheme()` from `src/lib/useTheme.ts` — cycles system/light/dark, persists to localStorage, applies CSS vars
- **Badges:** computed via `computeBadges()` in `src/lib/badges.ts` — only awarded when 2+ users loaded, clear winner, value > 0
- **Views:** `useView()` from `src/lib/useView.ts` — `people` or `repos`, kept in a separate `?view=` param (left out for `people`). The toolbar switches views; the drawer shows shared settings (auth, auto refresh) plus the current view's settings.
- **Stats:** defined in `src/lib/stats.ts` as `ALL_STATS` (People) and `src/lib/repoStats.ts` as `ALL_REPO_STATS` (Repos) — each has an id, label, and getValue function. Users toggle visibility in the drawer.
- **URL state:** encoded as base64 JSON in `?state=` param — contains users, org, from, to, stats, repos, repoStats (stat lists only when not the default)
- **Fetching:** `useContributions` and `useRepos` each fetch by themselves when their view is current, there is a token and config, and nothing is loaded yet (covers page load, first switch, and finishing sign-in). Refresh, `R` and auto refresh act on the current view only.
- **Repos query:** `src/lib/repos.ts` builds one GraphQL request with an alias per repo (owner/name as variables). A repo only failed when its alias is null; use `gqlPartial` for partial results.
- **Private repos:** sign-in asks for `read:user,read:org`; `repo` is an opt-in upgrade (`useAuth().grantRepoAccess`). The granted scope is stored with the token.
- **Date presets:** defined in `src/lib/datePresets.ts`, rendered as pills in the People view header (above `#dashboard`, so the PNG export leaves them out)

## Conventions

- Double quotes, semicolons (Biome default)
- Biome handles import sorting
- CSS linting is disabled (Tailwind `@tailwind` directives aren't standard CSS)
- Tailwind colors reference CSS custom properties (`var(--gh-bg)` etc.) for theme support
- SVGs must have `role="img"` + `aria-label` for a11y
- Labels must wrap or be associated with their inputs
- `biome-ignore` comments require a reason suffix

## README

- When adding user-facing features, updating commands, or changing the stack, update `README.md` to reflect the changes

## Things to avoid

- Don't use npm — use bun
- Don't push to remote — user pushes manually
- Don't add dependencies without asking — runtime deps are intentionally limited to React, PostHog (analytics) and html-to-image (export)
