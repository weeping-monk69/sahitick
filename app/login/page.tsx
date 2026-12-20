'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import {
  getPlanDisplayLabel,
  getRemainingFreeTrials,
  isProProfile,
} from '@/lib/accessControl';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  signOutActiveUser,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

type AuthMode = 'magic_link' | 'password_signin' | 'password_signup';

function sanitizeNext(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith('/') || nextParam.startsWith('//')) {
    return '/';
  }
  return nextParam;
}

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNext(searchParams.get('next'));
  const urlError = searchParams.get('error');

  const [authMode, setAuthMode] = useState<AuthMode>('magic_link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(urlError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
    setSuccessMsg(null);
    const client = getSupabaseBrowserClient();
    if (!client) {
      setErrorMsg(
        'Supabase environment variables are not configured. Use Local Demo Mode below.'
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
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

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const client = getSupabaseBrowserClient();
    if (!client) {
      setErrorMsg(
        'Supabase is not configured in this environment. Continue in Local Demo Mode below.'
      );
      return;
    }

    const cleanedEmail = email.trim();
    if (!cleanedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;

      if (authMode === 'magic_link') {
        const { error } = await client.auth.signInWithOtp({
          email: cleanedEmail,
          options: {
            emailRedirectTo: redirectTo,
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setSuccessMsg(
            `Magic sign-in link sent to ${cleanedEmail}. Open your inbox and click the link to continue.`
          );
        }
      } else if (authMode === 'password_signin') {
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const { error } = await client.auth.signInWithPassword({
          email: cleanedEmail,
          password,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          router.push(nextPath);
          router.refresh();
        }
      } else {
        if (password.length < 6) {
          setErrorMsg('Please choose a password with at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const { data, error } = await client.auth.signUp({
          email: cleanedEmail,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              full_name: fullName.trim() || cleanedEmail.split('@')[0],
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setSuccessMsg(
            `Account created for ${cleanedEmail}. Check your email to verify and activate your account.`
          );
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Authentication request failed.'
      );
    } finally {
      setSubmitting(false);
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

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#090A0D] text-[#F5F5F7]">
      {/* Subtle Ambient Emerald Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_55%_50%_at_50%_-5%,rgba(16,185,129,0.09),transparent)]"
      />

      {/* Translucent Glass Header */}
      <header className="relative z-10 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <SahiTickLogo />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition hover:border-emerald-500/35 hover:text-[#F5F5F7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to SahiTick
          </Link>
        </div>
      </header>

      {/* Linear-Style Centered Obsidian Auth Card */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-14 sm:px-6 sm:py-20">
        <div className="w-full max-w-md">
          {/* Top Minimal Branding */}
          <div className="mb-7 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#101217] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-400 ring-1 ring-inset ring-white/[0.04]">
              <ShieldCheck className="h-3 w-3" />
              Aspirant Workspace
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-[-0.03em] leading-[1.1] text-[#F5F5F7] sm:text-3xl">
              Sign in to SahiTick
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
              Sync your 8-Signal telemetry, Mistake Vault, and Founding Seat
              pass across desktop and mobile.
            </p>
          </div>

          {/* Centered Auth Card with Emerald Top Hairline */}
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] shadow-[0_24px_70px_rgba(0,0,0,0.55)] sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent"
            />

            {checkingSession ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#9CA3AF]">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                <span className="text-xs">Checking session status…</span>
              </div>
            ) : isAuthenticatedSupabase ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <UserIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#9CA3AF]">
                        Signed in as
                      </div>
                      <div className="truncate text-sm font-semibold text-[#F5F5F7]">
                        {activeProfile.full_name || activeProfile.email}
                      </div>
                      <div className="truncate font-mono text-[11px] text-[#6B7280]">
                        {activeProfile.email}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      isProProfile(activeProfile)
                        ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                        : 'border border-white/[0.09] bg-[#14171F] text-[#D1D5DB]'
                    }`}
                  >
                    {getPlanDisplayLabel(activeProfile.plan_tier)}
                  </span>
                </div>

                {!isProProfile(activeProfile) && (
                  <div className="rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-3.5 text-xs text-[#D1D5DB]">
                    <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B7280]">
                      Free Trial Quota Remaining
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
                      <span className="rounded-md border border-white/[0.07] bg-[#101217] px-2.5 py-1 text-emerald-400">
                        Diagnostic Mocks: {trials.fullMocksRemaining} /{' '}
                        {trials.fullMocksLimit}
                      </span>
                      <span className="rounded-md border border-white/[0.07] bg-[#101217] px-2.5 py-1 text-[#D1D5DB]">
                        Mini Drills: {trials.miniDrillsRemaining} /{' '}
                        {trials.miniDrillsLimit}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  <Link
                    href={nextPath}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                  >
                    Continue to SahiTick
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href="/pricing"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#14171F] px-3 py-2 text-xs font-medium text-[#F5F5F7] transition hover:border-emerald-500/35"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                      Manage Plan
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#090A0D] px-3 py-2 text-xs font-medium text-[#9CA3AF] transition hover:border-rose-500/35 hover:text-rose-300"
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
                  <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      Local Demo Mode Ready
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                      Supabase credentials are not configured in{' '}
                      <code className="rounded bg-[#090A0D] px-1 py-0.5 font-mono text-[11px] text-[#F5F5F7]">
                        .env.local
                      </code>
                      . Explore the full diagnostic player and reports
                      immediately.
                    </p>
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                    >
                      Continue in Local Demo Mode
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Google OAuth Button */}
                <button
                  type="button"
                  disabled={!isSupabaseConfigured || googleLoading}
                  onClick={handleGoogleOAuth}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#14171F] px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] transition hover:border-emerald-500/35 hover:bg-[#1C202B] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.73-2.9c-.98.66-2.23 1.06-3.55 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                    </svg>
                  )}
                  Continue with Google
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/[0.07]" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
                    or with email
                  </span>
                  <div className="h-px flex-1 bg-white/[0.07]" />
                </div>

                {/* Auth Mode Switcher */}
                <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-[#090A0D] p-1 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('magic_link');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`rounded-lg py-1.5 transition ${
                      authMode === 'magic_link'
                        ? 'bg-[#1C202B] text-[#F5F5F7] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#D1D5DB]'
                    }`}
                  >
                    Magic Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('password_signin');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`rounded-lg py-1.5 transition ${
                      authMode === 'password_signin'
                        ? 'bg-[#1C202B] text-[#F5F5F7] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#D1D5DB]'
                    }`}
                  >
                    Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('password_signup');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`rounded-lg py-1.5 transition ${
                      authMode === 'password_signup'
                        ? 'bg-[#1C202B] text-[#F5F5F7] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#D1D5DB]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {/* Email Form */}
                <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                  {authMode === 'password_signup' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          disabled={!isSupabaseConfigured}
                          className="w-full rounded-xl border border-white/[0.08] bg-[#090A0D] py-2.5 pl-9 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B7280] focus:border-emerald-500/50 focus:outline-none disabled:opacity-50"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aspirant@sahitick.in"
                        disabled={!isSupabaseConfigured}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#090A0D] py-2.5 pl-9 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B7280] focus:border-emerald-500/50 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {authMode !== 'magic_link' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
                        Password
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          disabled={!isSupabaseConfigured}
                          className="w-full rounded-xl border border-white/[0.08] bg-[#090A0D] py-2.5 pl-9 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B7280] focus:border-emerald-500/50 focus:outline-none disabled:opacity-50"
                        />
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!isSupabaseConfigured || submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    {authMode === 'magic_link'
                      ? 'Send Magic Sign-In Link'
                      : authMode === 'password_signin'
                        ? 'Sign In with Password'
                        : 'Create Free Account'}
                  </button>
                </form>

                {isSupabaseConfigured && (
                  <div className="mt-5 border-t border-white/[0.07] pt-4 text-center">
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className="text-xs font-medium text-[#9CA3AF] transition hover:text-emerald-400"
                    >
                      Or explore free diagnostic trials without signing in →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Subtle Compact Trust Strip */}
          <div className="mt-6 space-y-2 rounded-2xl border border-white/[0.06] bg-[#101217]/60 p-4 text-[11px] text-[#9CA3AF]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                1 Free Diagnostic Mock + 2 Around-PYQ Drills included free
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                Razorpay-verified{' '}
                <span className="font-mono text-[#F5F5F7] tabular-nums">
                  ₹399 GS-1 &amp; ₹599 Complete Founding Seat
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
        <div className="flex min-h-screen items-center justify-center bg-[#090A0D] text-[#9CA3AF]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
