'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  ChevronDown,
  LogIn,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getPlanDisplayLabel,
  isProProfile,
  isSuperAdminProfile,
} from '@/lib/accessControl';
import { buildLoginUrl } from '@/lib/authRedirect';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  signOutActiveUser,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

export interface AuthHeaderActionsProps {
  hidePricingLink?: boolean;
  variant?: 'dropdown' | 'inline';
  onActionClick?: () => void;
}

export default function AuthHeaderActions({
  hidePricingLink = false,
  variant = 'dropdown',
  onActionClick,
}: AuthHeaderActionsProps) {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const copy = uiCopy[lang].nav;
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari' : '';

  const [profile, setProfile] = useState<Profile | null>(null);
  const [source, setSource] = useState<'supabase' | 'local'>('local');
  const [loginHref, setLoginHref] = useState<string>('/login');
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const current = `${window.location.pathname}${window.location.search}`;
      setLoginHref(buildLoginUrl(current));
    } else if (pathname) {
      setLoginHref(buildLoginUrl(pathname));
    }
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const res = await getActiveProfile();
      if (!active) return;
      setProfile(res.profile);
      setSource(res.source);
    }
    void hydrate();

    const client = getSupabaseBrowserClient();
    const { data: sub } = client
      ? client.auth.onAuthStateChange(() => {
          void hydrate();
        })
      : { data: { subscription: null } };

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || source === 'supabase' ? profile : null;
  const isPro = isProProfile(authenticatedProfile);
  const isFounder = isSuperAdminProfile(authenticatedProfile);
  const isSignedIn = isSupabaseConfigured
    ? source === 'supabase'
    : Boolean(authenticatedProfile);

  const shortPlanBadge = isFounder
    ? 'Founder'
    : authenticatedProfile?.plan_tier === 'COMPLETE_PRO'
      ? 'Complete'
      : authenticatedProfile?.plan_tier === 'GS_PRO'
        ? 'GS Pro'
        : 'Free';

  const fullPlanLabel = getPlanDisplayLabel(
    authenticatedProfile?.plan_tier,
    authenticatedProfile?.email
  );

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutActiveUser();
      setMenuOpen(false);
      onActionClick?.();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  // Logged-out view: single crisp Sign In button
  if (!isSignedIn) {
    return (
      <div className="flex items-center gap-2">
        {!hidePricingLink && variant === 'dropdown' && (
          <Link
            href="/pricing"
            className={`hidden items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] sm:inline-flex ${langFont}`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
            <span>{copy.pricing}</span>
          </Link>
        )}
        <Link
          href={loginHref}
          onClick={onActionClick}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
            variant === 'inline' ? 'w-full py-2.5 text-sm' : ''
          } ${langFont}`}
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>{copy.signIn}</span>
        </Link>
      </div>
    );
  }

  // Mobile drawer inline account links
  if (variant === 'inline') {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              {authenticatedProfile?.email ??
                (isHi ? 'अकाउंट सक्रिय' : 'Aspirant Account')}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
              {fullPlanLabel}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
              isPro
                ? 'border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                : 'border border-[#DED5C3] bg-[#EDE6D6] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]'
            }`}
          >
            {shortPlanBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1">
          <Link
            href="/weekly-reports"
            onClick={onActionClick}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#1D1B18] ${langFont}`}
          >
            <BarChart3 className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
            {isHi ? 'वीकली रिपोर्ट्स' : 'Weekly Reports'}
          </Link>
          <Link
            href="/planner?recalibrate=1"
            onClick={onActionClick}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#1D1B18] ${langFont}`}
          >
            <SlidersHorizontal className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
            {isHi ? 'प्लानर सेटिंग्स' : 'Planner Settings'}
          </Link>
          <Link
            href="/login"
            onClick={onActionClick}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#1D1B18] ${langFont}`}
          >
            <User className="h-4 w-4 text-[#5C564C] dark:text-[#A39B8E]" />
            {isHi ? 'अकाउंट विवरण' : 'Account Details'}
          </Link>
          {isSupabaseConfigured && (
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#991B1B] transition hover:bg-[#B91C1C]/10 disabled:opacity-50 dark:text-[#F2ABA6] dark:hover:bg-[#E06C65]/15 ${langFont}`}
            >
              <LogOut className="h-4 w-4" />
              {signingOut
                ? isHi
                  ? 'लॉगआउट हो रहा है…'
                  : 'Signing out…'
                : isHi
                  ? 'साइन आउट'
                  : 'Sign Out'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Desktop Compact Account Dropdown
  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
          menuOpen
            ? 'border-[#14532D]/45 bg-[#FBF8F1] text-[#1A1815] dark:border-[#34A876]/45 dark:bg-[#1D1B18] dark:text-[#F3EFE6]'
            : 'border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/40'
        } ${langFont}`}
      >
        {isPro ? (
          <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
        ) : (
          <User className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
        )}
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
            isFounder
              ? 'bg-[#B45309]/12 text-[#92400E] dark:bg-[#D99B43]/15 dark:text-[#FBBF24]'
              : isPro
                ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
          }`}
        >
          {shortPlanBadge}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#5C564C] transition-transform dark:text-[#A39B8E] ${
            menuOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="animate-popover-in absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-stone-200/80 bg-[#FBF8F1] p-1.5 shadow-[0_10px_28px_rgba(26,24,21,0.09)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
        >
          <div className="border-b border-[#DED5C3]/80 px-2.5 py-2 dark:border-[#2E2A24]">
            <div className="truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              {authenticatedProfile?.email ??
                (isHi ? 'साहीटिक अकाउंट' : 'SahiTick Account')}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
              {fullPlanLabel}
            </div>
          </div>

          <div className="py-1">
            <Link
              role="menuitem"
              href="/weekly-reports"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 dark:text-[#E5DFD3] dark:hover:bg-[#26231E] ${langFont}`}
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {isHi ? 'वीकली रिपोर्ट्स' : 'Weekly Reports'}
            </Link>
            <Link
              role="menuitem"
              href="/planner?recalibrate=1"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 dark:text-[#E5DFD3] dark:hover:bg-[#26231E] ${langFont}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {isHi ? 'प्लानर सेटिंग्स' : 'Planner Settings'}
            </Link>
            <Link
              role="menuitem"
              href="/login"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 dark:text-[#E5DFD3] dark:hover:bg-[#26231E] ${langFont}`}
            >
              <User className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
              {isHi ? 'अकाउंट व पास' : 'Account & Plan'}
            </Link>
          </div>

          {isSupabaseConfigured && (
            <div className="border-t border-[#DED5C3]/80 pt-1 dark:border-[#2E2A24]">
              <button
                role="menuitem"
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#991B1B] transition hover:bg-[#B91C1C]/10 disabled:opacity-50 dark:text-[#F2ABA6] dark:hover:bg-[#E06C65]/15 ${langFont}`}
              >
                <LogOut className="h-3.5 w-3.5" />
                {signingOut
                  ? isHi
                    ? 'लॉगआउट हो रहा है…'
                    : 'Signing out…'
                  : isHi
                    ? 'साइन आउट'
                    : 'Sign Out'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
