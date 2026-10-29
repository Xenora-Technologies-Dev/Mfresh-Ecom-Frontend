/**
 * Only same-site relative paths are accepted as post-login targets, so a
 * crafted ?redirect_url cannot send users to another site.
 */
export function safeRedirectPath(value: string | null | undefined): string | null {
  if (!value) return null;
  let path = value.trim();
  try {
    // Clerk sometimes passes an absolute URL on our own origin.
    if (/^https?:\/\//i.test(path) && typeof window !== "undefined") {
      const url = new URL(path);
      if (url.origin !== window.location.origin) return null;
      path = `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    return null;
  }
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return null;
  if (/^\/(login|sign-in|sign-up)(\/|\?|#|$)/.test(path)) return null;
  return path;
}
