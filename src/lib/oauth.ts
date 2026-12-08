const GITHUB_CLIENT_ID = import.meta.env.VITE_PUBLIC_GITHUB_CLIENT_ID ?? "";
const GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
const OAUTH_PROXY_URL = import.meta.env.VITE_PUBLIC_OAUTH_PROXY_URL ?? "";
const OAUTH_REDIRECT_URI = import.meta.env.VITE_PUBLIC_OAUTH_REDIRECT_URI ?? "";
const OAUTH_SCOPES = "read:user,read:org";

const STORAGE_KEY = "ghcd-oauth";
const SESSION_STATE = "ghcd-oauth-state";
const SESSION_APP_STATE = "ghcd-app-state";

export const SESSION_CALLBACK_CODE = "ghcd-oauth-code";
export const SESSION_CALLBACK_STATE = "ghcd-oauth-callback-state";

// --- Types ---

export interface OAuthTokens {
  access_token: string;
  token_type: string;
  scope: string;
}

export interface StoredAuth {
  accessToken: string;
  /** Granted scopes, comma-separated. Missing for sign-ins stored before it was saved. */
  scope?: string;
}

/** Whether granted scopes include `repo`, which private repos need. */
export function hasRepoScope(scope?: string): boolean {
  return (scope ?? "").split(",").some((s) => s.trim() === "repo");
}

function generateRandomString(length: number): string {
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => charset[v % charset.length]).join("");
}

export function saveOAuthTokens(tokens: OAuthTokens): StoredAuth {
  const stored: StoredAuth = {
    accessToken: tokens.access_token,
    scope: tokens.scope,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  return stored;
}

export function loadOAuthTokens(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.accessToken === "string") {
      return parsed as StoredAuth;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearOAuthTokens(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function isOAuthConfigured(): boolean {
  return Boolean(GITHUB_CLIENT_ID && OAUTH_PROXY_URL);
}

/** Starts GitHub's authorize flow; `repo` additionally asks for access to private repos. */
export function startOAuthFlow({ repo = false }: { repo?: boolean } = {}): void {
  const state = generateRandomString(32);
  sessionStorage.setItem(SESSION_STATE, state);

  // Keep the whole query string (?state=, ?view=) so main.tsx can restore it on return
  if (window.location.search) {
    sessionStorage.setItem(SESSION_APP_STATE, window.location.search);
  }

  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    scope: repo ? `${OAUTH_SCOPES},repo` : OAUTH_SCOPES,
    state,
  });

  if (OAUTH_REDIRECT_URI) {
    params.set("redirect_uri", OAUTH_REDIRECT_URI);
  }

  window.location.href = `${GITHUB_AUTH_URL}?${params}`;
}

export async function exchangeCodeForToken(code: string, state: string): Promise<OAuthTokens> {
  const expectedState = sessionStorage.getItem(SESSION_STATE);
  if (state !== expectedState) {
    throw new Error("OAuth state mismatch — possible CSRF attack.");
  }

  const body: Record<string, string> = { code };

  if (OAUTH_REDIRECT_URI) {
    body.redirect_uri = OAUTH_REDIRECT_URI;
  }

  const res = await fetch(OAUTH_PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Token exchange failed: HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json.error) {
    throw new Error(`Token exchange failed: ${json.error_description || json.error}`);
  }

  // Clean up ephemeral session keys
  sessionStorage.removeItem(SESSION_STATE);
  sessionStorage.removeItem(SESSION_APP_STATE);

  return json as OAuthTokens;
}
