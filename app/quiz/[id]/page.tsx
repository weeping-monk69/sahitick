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
  const seedMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const initialQuestions: Question[] = seedQuiz
    ? seedQuiz.question_ids
        .map((qId) => seedMap.get(qId))
        .filter((q): q is Question => Boolean(q))
    : [];

  return (
    <QuizSessionLoader
      quizId={params.id}
      mode={mode}
      initialQuiz={seedQuiz}
      initialQuestions={initialQuestions}
      allKnownQuestions={SEED_QUESTIONS}
    />
  );
}
