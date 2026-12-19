/**
 * Public legal pages: the privacy policy, terms and account-deletion page (go-live L1, L2).
 *
 * The backend's Caddy edge serves them at /privacy, /terms and /delete-account on the API host, so by
 * default the base is the origin of EXPO_PUBLIC_API_URL (https://api.example.com/api ->
 * https://api.example.com). Set EXPO_PUBLIC_WEB_URL if the pages move to a separate website.
 */

export type LegalPage = 'privacy' | 'terms' | 'delete-account';

const origin = (url: string | undefined) => url?.trim().match(/^https?:\/\/[^/?#]+/i)?.[0] ?? null;

/** The site that serves the legal pages, or null when neither URL is set (a dev build on local services). */
export function legalBaseUrl(webUrl: string | undefined, apiUrl: string | undefined): string | null {
  return origin(webUrl) ?? origin(apiUrl);
}

/** Full URL of a legal page, or null when there is no site to link to. */
export function legalUrl(page: LegalPage): string | null {
  // Literal process.env reads: Expo inlines EXPO_PUBLIC_* at bundle time.
  const base = legalBaseUrl(process.env.EXPO_PUBLIC_WEB_URL, process.env.EXPO_PUBLIC_API_URL);
  return base ? `${base}/${page}` : null;
}
