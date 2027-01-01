'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import {
  getPlanDisplayLabel,
  getRemainingFreeTrials,
  isProProfile,
} from '@/lib/accessControl';
import {
  buildOAuthCallbackUrl,
  sanitizeReturnTo,
} from '@/lib/authRedirect';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  signOutActiveUser,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.login;
  const navCopy = uiCopy[lang].nav;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const nextPath = sanitizeReturnTo(
    searchParams.get('returnTo') ?? searchParams.get('next'),
    '/'
  );
  const urlError = searchParams.get('error');

  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(urlError);

  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      const res = await getActiveProfile();
      if (!active) return;
      setActiveProfile(res.profile);
      setProfileSource(res.source);
      setCheckingSession(false);
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleGoogleOAuth() {
    setErrorMsg(null);
    const client = getSupabaseBrowserClient();
    if (!client) {
      setErrorMsg(
        'Supabase environment variables are not configured. Use Local Demo Mode below.'
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectTo = buildOAuthCallbackUrl(
        window.location.origin,
        nextPath
      );
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Google sign-in failed.'
      );
      setGoogleLoading(false);
    }
  }

  async function handleSignOut() {
    await signOutActiveUser();
    setProfileSource('local');
    const res = await getActiveProfile();
    setActiveProfile(res.profile);
    router.refresh();
  }

  function handleContinueLocalDemo() {
    router.push(nextPath === '/login' ? '/' : nextPath);
  }

  const isAuthenticatedSupabase =
    isSupabaseConfigured && profileSource === 'supabase' && activeProfile;
  const trials = getRemainingFreeTrials(activeProfile);

  // Zero-drop continuity: an already signed-in visitor arriving with an explicit
  // `next` / `returnTo` is forwarded straight to the sanitized target.
  const hasExplicitNext = Boolean(
    searchParams.get('returnTo') ?? searchParams.get('next')
  );
  useEffect(() => {
    if (checkingSession || !isAuthenticatedSupabase) return;
    if (hasExplicitNext && nextPath !== '/' && nextPath !== '/login') {
      router.replace(nextPath);
    }
  }, [
    checkingSession,
    isAuthenticatedSupabase,
    hasExplicitNext,
    nextPath,
    router,
  ]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      {/* Frosted Header */}
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <SahiTickLogo />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href="/"
              className={`hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] sm:inline-flex ${bodyLangFont}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {navCopy.backToSahiTick}
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Archival Auth Card */}
      <main className="bg-paper-grid relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-14 sm:px-6 sm:py-20">
        <div className="w-full max-w-md">
          {/* Top Branding */}
          <div className="mb-7 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#34A876]">
              <ShieldCheck className="h-3 w-3" />
              {copy.badge}
            </div>
            <h1
              className={`mt-4 text-3xl leading-[1.1] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl ${displayHeadingFont}`}
            >
              {copy.title}
            </h1>
            <p
              className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
            >
              {copy.subtitle}
            </p>
          </div>

          {/* Auth Card */}
          <div className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_8px_28px_rgba(26,24,21,0.07)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
            />

            {checkingSession ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#5C564C] dark:text-[#A39B8E]">
                <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
                <span className="text-xs">Checking session status…</span>
              </div>
            ) : isAuthenticatedSupabase ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                      <UserIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                        Signed in as
                      </div>
                      <div className="truncate text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                        {activeProfile.full_name || activeProfile.email}
                      </div>
                      <div className="truncate font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                        {activeProfile.email}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      isProProfile(activeProfile)
                        ? 'border border-[#14532D]/35 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : 'border border-[#DED5C3] bg-[#EDE6D6] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                    }`}
                  >
                    {getPlanDisplayLabel(
                      activeProfile.plan_tier,
                      activeProfile.email
                    )}
                  </span>
                </div>

                {!isProProfile(activeProfile) && (
                  <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311]/75 dark:text-[#E5DFD3]">
                    <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                      Free Trial Quota Remaining
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
                      <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1 text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#34A876]">
                        Diagnostic Mocks: {trials.fullMocksRemaining} /{' '}
                        {trials.fullMocksLimit}
                      </span>
                      <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1 text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]">
                        Mini Drills: {trials.miniDrillsRemaining} /{' '}
                        {trials.miniDrillsLimit}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  <Link
                    href={nextPath}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
                  >
                    Continue to SahiTick
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href="/pricing"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-3 py-2 text-xs font-medium text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                      Manage Plan
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs font-medium text-[#5C564C] transition hover:border-[#B91C1C]/40 hover:text-[#B91C1C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#E06C65]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {/* Local Demo Mode Banner when Supabase env vars are absent */}
                {!isSupabaseConfigured && (
                  <div className="mb-5 rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.06] p-4 dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#14532D] dark:text-[#34A876]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Local Demo Mode Ready
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                      Supabase credentials are not configured in{' '}
                      <code className="rounded bg-[#EDE6D6] px-1 py-0.5 font-mono text-[11px] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
                        .env.local
                      </code>
                      . Explore the full diagnostic player and reports
                      immediately.
                    </p>
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
                    >
                      Continue in Local Demo Mode
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Google-Only Primary CTA (Auto Sign-Up for new users, Instant Sign-In for returning users) */}
                <button
                  type="button"
                  disabled={!isSupabaseConfigured || googleLoading}
                  onClick={handleGoogleOAuth}
                  className={`flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1A1815] px-4 py-3 text-sm font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#34A876] dark:text-[#14532D]" />
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5">
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                        />
                        <path
                          fill="#34A876"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.73-2.9c-.98.66-2.23 1.06-3.55 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                      </svg>
                    </span>
                  )}
                  {googleLoading
                    ? isHi
                      ? 'Google पर जा रहे हैं…'
                      : 'Redirecting to Google…'
                    : copy.googleCta}
                </button>

                <p
                  className={`mt-3 text-center text-[11px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                >
                  {isHi
                    ? 'पहली बार आ रहे हैं? आपका निःशुल्क खाता अपने-आप बन जाएगा। पहले से सदस्य हैं? तुरंत साइन इन होगा।'
                    : 'First time here? Your free account is created automatically. Returning aspirant? Instant sign-in.'}
                </p>

                {isSupabaseConfigured && (
                  <div className="mt-5 border-t border-[#DED5C3] pt-4 text-center dark:border-[#2E2A24]">
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className={`text-xs font-medium text-[#5C564C] transition hover:text-[#14532D] dark:text-[#A39B8E] dark:hover:text-[#34A876] ${bodyLangFont}`}
                    >
                      {copy.exploreFree}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Compact Trust Strip */}
          <div className="mt-6 space-y-2 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/85 p-4 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18]/80 dark:text-[#A39B8E]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <span>
                Free GS-1 &amp; CSAT diagnostic mocks included before upgrading
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <span>
                Razorpay-verified{' '}
                <span className="font-mono font-medium text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  ₹399 GS-1 Foundation &amp; ₹699 Complete Prelims Pass
                </span>
              </span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F1E7] text-[#5C564C] dark:bg-[#141311] dark:text-[#A39B8E]">
          <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
