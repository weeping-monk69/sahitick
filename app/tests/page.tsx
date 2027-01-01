import React from 'react';
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import TestHub from '@/components/TestHub';
import ReadinessCompactBar from '@/components/shared/ReadinessCompactBar';
import { SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import { enrichQuizWithMeta } from '@/lib/supabaseClient';

export const metadata: Metadata = {
  title: 'Test Library — SahiTick',
  description:
    'Official UPSC PYQs, Signature Full Mocks, Drills and Weekly CA for GS Paper-I and CSAT.',
};

export default function TestsPage() {
  const seedQuestionMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const initialQuizzes = SEED_QUIZZES.map((quiz) =>
    enrichQuizWithMeta(quiz, seedQuestionMap)
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />
      <main>
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <ReadinessCompactBar />
        </div>
        <TestHub
          initialQuizzes={initialQuizzes}
          initialQuestions={SEED_QUESTIONS}
        />
      </main>
      <Footer />
    </div>
  );
}
