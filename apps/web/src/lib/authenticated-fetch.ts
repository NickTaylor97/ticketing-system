import { getSessionUserId } from "./user-session.ts";

// Browser API client for this app. The header represents the demo session only.
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  if (!url.startsWith("/api/")) {
    throw new Error("authenticatedFetch expects a local /api/ URL.");
  }

  const headers = new Headers(options.headers);
  const userId = getSessionUserId();
  if (userId) headers.set("X-User-Id", userId);

  return fetch(url, { ...options, headers });
}
