'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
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
    <div className="relative min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,rgba(79,70,229,0.24),transparent)]"
      />

      {/* Minimal Header */}
      <header className="relative z-10 border-b border-slate-800/80 bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/40 bg-indigo-600/20 text-indigo-300">
              <Activity className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              PrelimsAudit
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Platform
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        {/* Left Value Proposition Panel */}
        <div className="lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            RLS-Protected Aspirant Workspace
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Sync Your Behavioral Telemetry, Mistake Vault &amp; Pro Pass
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Every free account starts with{' '}
            <strong className="text-slate-200">
              1 Full-Length Diagnostic Mock
            </strong>{' '}
            and <strong className="text-slate-200">2 Around-PYQ Mini Drills</strong>{' '}
            — with 100% unlocked Post-Mortem Diagnostic Reports.
          </p>

          <div className="mt-6 space-y-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/80 p-4 text-xs text-slate-300">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Full Post-Mortem Included:</strong>{' '}
                50-50 ROI, 8-Factor Mistake Classifier, and Bouncer Discipline on
                every free attempt.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
              <span>
                <strong className="text-white">Cross-Device Cloud Vault:</strong>{' '}
                Your clickstream analytics and Mistake Vault stay synced across
                desktop &amp; mobile.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
              <span>
                <strong className="text-white">Server-Verified Billing:</strong>{' '}
                Razorpay HMAC-verified ₹499 GS-1 &amp; ₹699 Complete GS-1 + CSAT
                passes.
              </span>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120]/95 p-6 shadow-2xl shadow-indigo-950/30 sm:p-8">
            {checkingSession ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
                <span className="text-xs">Checking session status…</span>
              </div>
            ) : isAuthenticatedSupabase ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
                      <UserIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Signed in as</div>
                      <div className="text-sm font-semibold text-white">
                        {activeProfile.full_name || activeProfile.email}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {activeProfile.email}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                      isProProfile(activeProfile)
                        ? 'border border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                        : 'border border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {getPlanDisplayLabel(activeProfile.plan_tier)}
                  </span>
                </div>

                {!isProProfile(activeProfile) && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-300">
                    <div className="font-medium text-slate-200">
                      Free Trial Quota Remaining
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px]">
                      <span className="rounded bg-slate-900 px-2.5 py-1 text-emerald-300">
                        Diagnostic Mocks: {trials.fullMocksRemaining} /{' '}
                        {trials.fullMocksLimit}
                      </span>
                      <span className="rounded bg-slate-900 px-2.5 py-1 text-indigo-300">
                        Mini Drills: {trials.miniDrillsRemaining} /{' '}
                        {trials.miniDrillsLimit}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href={nextPath}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    Continue to PrelimsAudit
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Manage Plan
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Local Demo Mode Banner when Supabase env vars are absent */}
                {!isSupabaseConfigured && (
                  <div className="mb-6 rounded-xl border border-indigo-500/40 bg-indigo-950/35 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          Local Demo Mode Ready
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          Supabase credentials are not configured in{' '}
                          <code className="rounded bg-slate-900 px-1 py-0.5 font-mono text-[11px] text-indigo-200">
                            .env.local
                          </code>
                          . You can explore the full diagnostic player,
                          post-mortem reports, and trial gating immediately in
                          Local Demo Mode.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-950/60 transition hover:bg-indigo-500"
                    >
                      Continue in Local Demo Mode
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-white">
                    Sign in to PrelimsAudit
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Use Google OAuth, passwordless Magic Link, or Email &amp;
                    Password.
                  </p>
                </div>

                {/* Google OAuth Button */}
                <button
                  type="button"
                  disabled={!isSupabaseConfigured || googleLoading}
                  onClick={handleGoogleOAuth}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-indigo-500/50 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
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
                  <div className="h-px flex-1 bg-slate-800" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    or continue with email
                  </span>
                  <div className="h-px flex-1 bg-slate-800" />
                </div>

                {/* Auth Mode Switcher */}
                <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('magic_link');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`rounded-lg py-1.5 transition ${
                      authMode === 'magic_link'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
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
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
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
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Email Form */}
                <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                  {authMode === 'password_signup' && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          disabled={!isSupabaseConfigured}
                          className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aspirant@example.com"
                        disabled={!isSupabaseConfigured}
                        className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {authMode !== 'magic_link' && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Password
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          disabled={!isSupabaseConfigured}
                          className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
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
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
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

                {/* Secondary Local Demo Mode option even when Supabase IS configured */}
                {isSupabaseConfigured && (
                  <div className="mt-5 border-t border-slate-800/80 pt-4 text-center">
                    <button
                      type="button"
                      onClick={handleContinueLocalDemo}
                      className="text-xs font-medium text-slate-400 transition hover:text-indigo-300"
                    >
                      Or explore free diagnostic trials without signing in →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060913] text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
