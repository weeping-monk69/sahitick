import React from 'react';
import QuizSessionLoader from '@/components/quiz/QuizSessionLoader';
import { SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import type { QuizMode } from '@/hooks/useQuestionTelemetry';
import type { Question } from '@/types/diagnostic';

interface QuizPageProps {
  params: {
    id: string;
  };
  searchParams?: {
    mode?: string | string[];
  };
}

export default function QuizPage({ params, searchParams }: QuizPageProps) {
  const rawMode = Array.isArray(searchParams?.mode)
    ? searchParams?.mode[0]
    : searchParams?.mode;
  const mode: QuizMode = rawMode === 'practice' ? 'practice' : 'exam';

  const seedQuiz = SEED_QUIZZES.find((q) => q.id === params.id) ?? null;
  const isFreeTrialQuiz = Boolean(
    seedQuiz &&
      seedQuiz.is_free_trial &&
      seedQuiz.paper_type === 'GS_1' &&
      (seedQuiz.quiz_tier === 'FULL_MOCK' || seedQuiz.quiz_tier === 'MINI_DRILL')
  );

  // Never serialize locked Pro question stems or answers into RSC client props;
  // QuizSessionLoader fetches entitled questions from Supabase after verifying auth & Pro status.
  const freeTrialQuestionIds = new Set<string>();
  for (const qz of SEED_QUIZZES) {
    if (
      qz.is_free_trial &&
      qz.paper_type === 'GS_1' &&
      (qz.quiz_tier === 'FULL_MOCK' || qz.quiz_tier === 'MINI_DRILL')
    ) {
      for (const qId of qz.question_ids) {
        freeTrialQuestionIds.add(qId);
      }
    }
  }

  const publicFreeQuestions = SEED_QUESTIONS.filter((q) =>
    freeTrialQuestionIds.has(q.id)
  );
  const publicFreeMap = new Map(publicFreeQuestions.map((q) => [q.id, q]));

  const initialQuestions: Question[] =
    isFreeTrialQuiz && seedQuiz
      ? seedQuiz.question_ids
          .map((qId) => publicFreeMap.get(qId))
          .filter((q): q is Question => Boolean(q))
      : [];

  return (
    <QuizSessionLoader
      quizId={params.id}
      mode={mode}
      initialQuiz={seedQuiz}
      initialQuestions={initialQuestions}
      allKnownQuestions={publicFreeQuestions}
    />
  );
}
