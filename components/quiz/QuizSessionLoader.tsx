'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Lock, Sparkles } from 'lucide-react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import type { QuizMode } from '@/hooks/useQuestionTelemetry';
import { evaluateQuizAccess } from '@/lib/accessControl';
import {
  getActiveProfile,
  getQuizWithQuestions,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type { Profile, Question, Quiz } from '@/types/diagnostic';
import QuizPlayer from './QuizPlayer';

interface QuizSessionLoaderProps {
  quizId: string;
  mode: QuizMode;
  initialQuiz: Quiz | null;
  initialQuestions: Question[];
  allKnownQuestions: Question[];
}

export default function QuizSessionLoader({
  quizId,
  mode,
  initialQuiz,
  initialQuestions,
  allKnownQuestions,
}: QuizSessionLoaderProps) {
  const [quiz, setQuiz] = useState<Quiz | null>(initialQuiz);
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState<boolean>(
    !initialQuiz || initialQuestions.length === 0
  );
  const [profileLoaded, setProfileLoaded] = useState<boolean>(false);
  const [upgradeOpen, setUpgradeOpen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [quizRes, profileRes] = await Promise.all([
        getQuizWithQuestions(quizId),
        getActiveProfile(),
      ]);
      if (!active) return;
      if (quizRes.quiz) {
        setQuiz(quizRes.quiz);
        setQuestions(quizRes.questions);
      }
      setProfile(profileRes.profile);
      setProfileSource(profileRes.source);
      setProfileLoaded(true);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [quizId]);

  if (loading || !profileLoaded) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#060913] px-4 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
        <p className="text-xs font-medium text-slate-400">
          Initializing behavioral telemetry engine…
        </p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b1120] p-6 text-center">
          <h1 className="text-lg font-semibold text-white">Quiz Not Found</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            We couldn&apos;t locate a UPSC Prelims test matching ID{' '}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-slate-300">
              {quizId}
            </code>
            .
          </p>
          <Link
            href="/#test-hub"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Test Hub
          </Link>
        </div>
      </div>
    );
  }

  const effectiveProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const access = evaluateQuizAccess(effectiveProfile, quiz);

  if (!access.allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-4">
        <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#0b1120] p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-white">
            {access.reason === 'REQUIRES_COMPLETE_PRO'
              ? 'Complete Prelims Pass Required'
              : access.reason === 'FREE_FULL_MOCK_EXHAUSTED' ||
                  access.reason === 'FREE_MINI_DRILL_EXHAUSTED'
                ? 'Free Trial Quota Used'
                : 'Prelims Pass Required'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            <strong className="text-slate-200">{quiz.title}</strong> —{' '}
            {access.message}
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Unlock Prelims Pass
            </button>
            <Link
              href="/#test-hub"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Test Hub
            </Link>
          </div>
        </div>

        <UpgradeModal
          open={upgradeOpen}
          onClose={() => setUpgradeOpen(false)}
          triggerFeature={quiz.paper_type === 'CSAT' ? 'CSAT' : 'QUIZ'}
          lockedItemTitle={quiz.title}
          defaultTier={access.requiredTier ?? 'COMPLETE_PRO'}
          onUpgradeSuccess={async (updated) => {
            setProfile(updated);
            setProfileSource(isSupabaseConfigured ? 'supabase' : 'local');
            setUpgradeOpen(false);
            setLoading(true);
            const refreshed = await getQuizWithQuestions(quizId);
            if (refreshed.quiz) {
              setQuiz(refreshed.quiz);
              setQuestions(refreshed.questions);
            }
            setLoading(false);
          }}
        />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b1120] p-6 text-center">
          <h1 className="text-lg font-semibold text-white">
            Questions Unavailable
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            This quiz has no loaded questions yet or is still being published.
          </p>
          <Link
            href="/#test-hub"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Test Hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <QuizPlayer
      quiz={quiz}
      questions={questions}
      allKnownQuestions={allKnownQuestions}
      mode={mode}
    />
  );
}
