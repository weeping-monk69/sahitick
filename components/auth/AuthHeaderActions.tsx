'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { getPlanDisplayLabel, isProProfile } from '@/lib/accessControl';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

export default function AuthHeaderActions() {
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
  const isSignedInSupabase = isSupabaseConfigured && source === 'supabase';

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {isPro ? (
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25 sm:gap-1.5 sm:px-3 sm:py-2"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span className="sm:hidden">Pro</span>
          <span className="hidden sm:inline">
            {getPlanDisplayLabel(authenticatedProfile?.plan_tier)}
          </span>
        </Link>
      ) : (
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-500/50 hover:text-white sm:gap-1.5 sm:px-3 sm:py-2"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span>Pricing</span>
        </Link>
      )}

      <Link
        href="/login"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white sm:gap-1.5 sm:px-3 sm:py-2"
      >
        <LogIn className="h-3.5 w-3.5 text-indigo-400" />
        <span>{isSignedInSupabase ? 'Account' : 'Sign In'}</span>
      </Link>
    </div>
  );
}
