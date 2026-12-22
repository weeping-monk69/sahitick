'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getPlanDisplayLabel,
  isProProfile,
  isSuperAdminProfile,
} from '@/lib/accessControl';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

export interface AuthHeaderActionsProps {
  hidePricingLink?: boolean;
}

export default function AuthHeaderActions({
  hidePricingLink = false,
}: AuthHeaderActionsProps) {
  const { lang } = useLanguage();
  const copy = uiCopy[lang].nav;
  const isHi = lang === 'hi';

  const [profile, setProfile] = useState<Profile | null>(null);
  const [source, setSource] = useState<'supabase' | 'local'>('local');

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

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || source === 'supabase' ? profile : null;
  const isPro = isProProfile(authenticatedProfile);
  const isFounder = isSuperAdminProfile(authenticatedProfile);
  const isSignedInSupabase = isSupabaseConfigured && source === 'supabase';

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {isFounder ? (
        <Link
          href="/login"
          title="Super Admin — Full Lifetime Pro Access Active"
          className="inline-flex items-center gap-1 rounded-lg border border-[#B45309]/40 bg-[#B45309]/12 px-2.5 py-1.5 font-mono text-[10.5px] font-bold tracking-wider text-[#92400E] transition hover:bg-[#B45309]/18 dark:border-[#D99B43]/45 dark:bg-[#D99B43]/15 dark:text-[#FBBF24] sm:gap-1.5 sm:px-3 sm:py-2"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
          <span className="sm:hidden">FOUNDER</span>
          <span className="hidden sm:inline">FOUNDER / PRO</span>
        </Link>
      ) : isPro ? (
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1 rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#14532D] transition hover:bg-[#14532D]/15 dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#34A876] dark:hover:bg-[#34A876]/25 sm:gap-1.5 sm:px-3 sm:py-2"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
          <span className="sm:hidden">Pro</span>
          <span className="hidden sm:inline">
            {getPlanDisplayLabel(
              authenticatedProfile?.plan_tier,
              authenticatedProfile?.email
            )}
          </span>
        </Link>
      ) : !hidePricingLink ? (
        <Link
          href="/pricing"
          className={`inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 text-xs font-medium text-[#5C564C] shadow-[0_1px_2px_rgba(26,24,21,0.04)] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#34A876]/40 dark:hover:text-[#F3EFE6] sm:gap-1.5 sm:px-3 sm:py-2 ${
            isHi ? 'font-devanagari' : ''
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
          <span>{copy.pricing}</span>
        </Link>
      ) : null}

      <Link
        href="/login"
        className={`inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 text-xs font-medium text-[#1A1815] shadow-[0_1px_2px_rgba(26,24,21,0.04)] transition hover:border-[#1A1815]/40 hover:bg-[#EDE6D6] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#F3EFE6]/30 dark:hover:bg-[#26231E] sm:gap-1.5 sm:px-3 sm:py-2 ${
          isHi ? 'font-devanagari' : ''
        }`}
      >
        <LogIn className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
        <span>{isSignedInSupabase ? copy.account : copy.signIn}</span>
      </Link>
    </div>
  );
}
