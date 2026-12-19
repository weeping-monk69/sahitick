'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { getPlanDisplayLabel, isProProfile } from '@/lib/accessControl';
import { getActiveProfile, isSupabaseConfigured } from '@/lib/supabaseClient';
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
    return () => {
      active = false;
    };
  }, []);

  const isPro = isProProfile(profile);
  const isSignedInSupabase = isSupabaseConfigured && source === 'supabase';

  return (
    <div className="flex items-center gap-2">
      {isPro ? (
        <Link
          href="/pricing"
          className="hidden items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 font-mono text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/25 sm:inline-flex"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          {getPlanDisplayLabel(profile?.plan_tier)}
        </Link>
      ) : (
        <Link
          href="/pricing"
          className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-indigo-500/50 hover:text-white sm:inline-flex"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          Pricing
        </Link>
      )}

      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
      >
        <LogIn className="h-3.5 w-3.5 text-indigo-400" />
        <span>{isSignedInSupabase ? 'Account' : 'Sign In'}</span>
      </Link>
    </div>
  );
}
