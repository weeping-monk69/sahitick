/**
 * Strictly validates an internal relative redirect path to block open redirects
 * (e.g., `//evil.com`, `https://evil.com`, `/\evil.com`, control characters)
 * while preserving legitimate internal pathnames + query strings + hashes.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback = '/'
): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Reject control chars, CR/LF, and backslashes
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) {
    return fallback;
  }

  // Must start with a single leading `/` (never `//` protocol-relative)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }

  // Verify parsed URL stays strictly on a synthetic local origin
  try {
    const base = 'https://sahitick.local';
    const parsed = new URL(trimmed, base);
    if (parsed.origin !== base) {
      return fallback;
    }
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (!normalized.startsWith('/') || normalized.startsWith('//')) {
      return fallback;
    }
    // Avoid infinite redirect loops back onto auth endpoints
    if (
      parsed.pathname === '/auth/callback' ||
      parsed.pathname.startsWith('/auth/callback/')
    ) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}

/**
 * Builds a `/login?returnTo=...` URL preserving the exact internal path + query string.
 */
export function buildLoginUrl(returnTo: string | null | undefined): string {
  const safe = sanitizeReturnTo(returnTo, '/');
  if (safe === '/' || safe === '/login' || safe.startsWith('/login?')) {
    return '/login';
  }
  return `/login?returnTo=${encodeURIComponent(safe)}`;
}

/**
 * Builds the Supabase OAuth callback URL carrying a sanitized `returnTo` path.
 */
export function buildOAuthCallbackUrl(
  origin: string,
  returnTo: string | null | undefined
): string {
  const safe = sanitizeReturnTo(returnTo, '/');
  return `${origin}/auth/callback?returnTo=${encodeURIComponent(safe)}`;
}
