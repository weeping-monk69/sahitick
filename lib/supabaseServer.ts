import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import {
  applySuperAdminOverride,
  isSuperAdminEmail,
} from '@/lib/accessControl';
import type { Profile } from '@/types/diagnostic';

// ============================================================================
// Server-Only Guards & Environment Detection
// ============================================================================

function assertServerRuntime(caller: string): void {
  if (typeof window !== 'undefined') {
    throw new Error(
      `Security violation: ${caller} must only be imported and executed in server code (API routes / Server Components).`
    );
  }
}

function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
}

function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
}

function getSupabaseServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
}

export function isSupabaseServerConfigured(): boolean {
  const url = getSupabaseUrl();
  const anon = getSupabaseAnonKey();
  return Boolean(
    url &&
      anon &&
      !url.includes('your-project-id') &&
      !anon.includes('your-anon-key')
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceRoleKey();
  return Boolean(
    url &&
      serviceKey &&
      !url.includes('your-project-id') &&
      !serviceKey.includes('your-service-role')
  );
}

// ============================================================================
// 1. SSR Supabase Client (Cookie-backed, RLS-enforced as authenticated user)
// ============================================================================

/**
 * Creates a request-scoped Supabase SSR client using Next.js `cookies()`.
 * Safe for Server Components, Route Handlers, and Server Actions.
 * Returns `null` when Supabase env vars are not configured (Local Demo Mode).
 */
export function createSupabaseServerClient(): SupabaseClient | null {
  assertServerRuntime('createSupabaseServerClient');

  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const cookieStore = cookies();

  return createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // `setAll` can throw when invoked from a read-only Server Component;
          // `middleware.ts` handles refreshing session cookies on navigation.
        }
      },
    },
  });
}

// ============================================================================
// 2. Service-Role Admin Client (Strictly restricted to server API routes)
// ============================================================================

/**
 * Creates a Supabase Admin client using `SUPABASE_SERVICE_ROLE_KEY` that
 * bypasses RLS for verified server-side billing/entitlement mutations ONLY
 * (e.g., coupon validation, creating Razorpay payment rows, upgrading
 * `profiles.is_pro` & `profiles.plan_tier` after HMAC-SHA256 verification).
 *
 * NEVER import or call this from Client Components or expose the key to browsers.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  assertServerRuntime('createSupabaseAdminClient');

  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  return createClient(getSupabaseUrl(), getSupabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

// ============================================================================
// 3. Server Auth + Profile Context Helper
// ============================================================================

export interface ServerAuthContext {
  user: User | null;
  profile: Profile | null;
  supabase: SupabaseClient | null;
}

/**
 * Verifies the active Supabase user via `auth.getUser()` (never trusts raw
 * unverified cookies) and loads their corresponding `profiles` row.
 */
export async function getServerAuthContext(options?: {
  skipProfile?: boolean;
}): Promise<ServerAuthContext> {
  assertServerRuntime('getServerAuthContext');

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return { user: null, profile: null, supabase: null };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { user: null, profile: null, supabase };
  }

  if (options?.skipProfile) {
    return {
      user,
      profile: null,
      supabase,
    };
  }

  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  let resolvedProfile = (profileData as Profile | null) ?? null;
  if (resolvedProfile) {
    resolvedProfile = applySuperAdminOverride({
      ...resolvedProfile,
      email: resolvedProfile.email || user.email || '',
    });
  } else if (isSuperAdminEmail(user.email)) {
    resolvedProfile = {
      id: user.id,
      email: user.email ?? '',
      full_name:
        (user.user_metadata?.full_name as string | undefined) ?? 'Founder',
      plan_tier: 'COMPLETE_PRO',
      is_pro: true,
      free_full_mocks_used: 0,
      free_mini_drills_used: 0,
      email_opt_in: true,
      created_at: user.created_at ?? new Date().toISOString(),
    };
  }

  return {
    user,
    profile: resolvedProfile,
    supabase,
  };
}
