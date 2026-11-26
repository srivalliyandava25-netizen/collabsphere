const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const API_URL = rawApiUrl.replace(/\/+$/, "");

/**
 * Safely parse a Fetch Response as JSON.
 * Prevents "Unexpected token '<', <!DOCTYPE ... is not valid JSON" when an
 * HTML error/fallback page is returned, surfacing a clear error instead.
 */
export async function parseJsonResponse(response) {
  const text = await response.text();
  if (!text) {
    return {};
  }

  const trimmed = text.trim();
  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html") || trimmed.startsWith("<")) {
    throw new Error(
      `Server returned an HTML response (HTTP ${response.status}) instead of JSON. Check that the backend API is running and the endpoint exists.`
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Invalid JSON response from server (HTTP ${response.status}).`
    );
  }
}
