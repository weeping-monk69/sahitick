import React from 'react';
import LandingPageClient from '@/components/landing/LandingPageClient';
import {
  SAMPLE_WEEKLY_REPORT,
  SEED_QUESTIONS,
  SEED_QUIZZES,
} from '@/data/seed_data';
import { enrichQuizWithMeta } from '@/lib/supabaseClient';

export default function HomePage() {
  const seedQuestionMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const initialQuizzes = SEED_QUIZZES.map((quiz) =>
    enrichQuizWithMeta(quiz, seedQuestionMap)
  );

  return (
    <LandingPageClient
      initialQuizzes={initialQuizzes}
      initialQuestions={SEED_QUESTIONS}
      sampleReport={SAMPLE_WEEKLY_REPORT}
    />
  );
}
