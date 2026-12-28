export interface QuestionSourceBadgeInput {
  source_type?: string | null;
  exam_year?: number | null;
  year?: number | null;
  lang?: 'en' | 'hi';
}

export interface QuestionSourceBadge {
  label: string;
  compactLabel: string;
  isOfficialPyq: boolean;
}

export type QuestionBadgeSurface = 'parchment' | 'slate';

export function getQuestionSourceBadge(
  input: QuestionSourceBadgeInput
): QuestionSourceBadge | null {
  const resolvedYear = input.exam_year ?? input.year ?? null;
  const isValidYear =
    typeof resolvedYear === 'number' &&
    Number.isFinite(resolvedYear) &&
    resolvedYear >= 2010 &&
    resolvedYear <= 2030;

  if (input.source_type === 'PYQ_15YR') {
    if (isValidYear) {
      return {
        label: 'UPSC PYQ ' + resolvedYear,
        compactLabel: 'PYQ ' + resolvedYear,
        isOfficialPyq: true,
      };
    }
    return {
      label: 'UPSC PYQ',
      compactLabel: 'PYQ',
      isOfficialPyq: true,
    };
  }

  if (input.source_type === 'STATIC_AROUND_PYQ') {
    return {
      label: 'Static · PYQ Pattern',
      compactLabel: 'PYQ Pattern',
      isOfficialPyq: false,
    };
  }

  if (input.source_type === 'WEEKLY_CA') {
    return {
      label: isValidYear ? 'CA ' + resolvedYear : 'Current Affairs',
      compactLabel: isValidYear ? 'CA ' + resolvedYear : 'CA',
      isOfficialPyq: false,
    };
  }

  if (isValidYear) {
    const yearStr = String(resolvedYear);
    return {
      label: yearStr,
      compactLabel: yearStr,
      isOfficialPyq: false,
    };
  }

  return null;
}

export function getQuestionBadgeClasses(
  isOfficialPyq: boolean,
  surface: QuestionBadgeSurface = 'parchment'
): string {
  const base =
    'metric-num inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] leading-tight tracking-wide whitespace-nowrap';

  if (surface === 'slate') {
    if (isOfficialPyq) {
      return (
        base +
        ' border-amber-500/35 bg-amber-500/10 font-semibold text-amber-300'
      );
    }
    return base + ' border-slate-700/80 bg-slate-900/90 font-medium text-slate-300';
  }

  if (isOfficialPyq) {
    return (
      base +
      ' border-[#B45309]/35 bg-[#B45309]/[0.08] font-semibold text-[#92400E] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/12 dark:text-[#D99B43]'
    );
  }

  return (
    base +
    ' border-[#DED5C3] bg-[#F6F1E7] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
  );
}
