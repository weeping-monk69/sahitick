import { z } from 'zod';
import {
  CANONICAL_SUBJECT_BY_SLUG,
  type EnergyMode,
  type MockScoreBand,
  type PlannerCheckinIntent,
  type SubjectBaselineLevel,
  type SubjectPace,
  type TodayOverride,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import type { PlanTier } from '@/types/diagnostic';

// ============================================================================
// Domain Types — Cost-Protected "Talk to Your Planner" Mentor Engine
// ============================================================================

export type PlannerAiAccessMode = 'founder_only' | 'paid_and_founder' | 'all';

export type PlannerAiEngineReason =
  | 'founder_ai'
  | 'paid_ai'
  | 'global_ai'
  | 'smart_engine_default'
  | 'quota_reached_fallback'
  | 'no_api_key_fallback';

export interface PlannerAiAccessDecision {
  allowed: boolean;
  engineReason: PlannerAiEngineReason;
  remainingAiToday: number;
  dailyLimit: number;
}

export type MentorAction =
  | {
      type: 'set_today_override';
      energy_mode: EnergyMode;
      hours_override?: number;
      focus_subjects?: string[];
      avoid_subjects?: string[];
      mentor_note?: string;
    }
  | {
      type: 'update_subject_baseline';
      subject_slug: string;
      level: SubjectBaselineLevel;
    }
  | {
      type: 'set_subject_pace';
      subject_slug: string;
      pace: SubjectPace;
    }
  | {
      type: 'trigger_smart_rebalance';
    }
  | {
      type: 'toggle_csat_shield';
      enabled: boolean;
    };

export interface PlannerTodaySummary {
  daysLeft: number;
  tier1Locked: number;
  tier1Total: number;
  dueVaultCount: number;
  falseConfidenceCount: number;
  dailyHours: number;
  mockScoreBand: MockScoreBand;
  activeEnergyMode: EnergyMode;
  isConsolidationDay: boolean;
  slotTitles: string[];
}

export interface PlannerCheckinContext {
  userMessage: string;
  currentPlan: UserStudyPlan;
  gapDays: number;
  activeSubjects: string[];
  todaySummary: PlannerTodaySummary;
  todayIST: string;
}

export interface PlannerCheckinResult {
  intent: PlannerCheckinIntent;
  mentor_reply: string;
  actions: MentorAction[];
  usedLlm: boolean;
  engine_mode: 'ai' | 'smart_rules';
  engine_reason: PlannerAiEngineReason;
  remaining_ai_today: number;
}

// ============================================================================
// Server-Side Cost-Protected AI Access & Quota Gate
// ============================================================================

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
}

function getAccessMode(): PlannerAiAccessMode {
  const raw = (process.env.PLANNER_AI_ACCESS_MODE ?? 'founder_only')
    .trim()
    .toLowerCase();
  if (raw === 'paid_and_founder' || raw === 'all') {
    return raw;
  }
  return 'founder_only';
}

function getFounderEmails(): string[] {
  const raw = process.env.PLANNER_AI_FOUNDER_EMAILS ?? '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0);
}

export function evaluatePlannerAiAccess(params: {
  userEmail: string | null | undefined;
  planTier: PlanTier | null | undefined;
  usedLlmTodayCount: number;
}): PlannerAiAccessDecision {
  const { userEmail, planTier, usedLlmTodayCount } = params;

  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  const mode = getAccessMode();
  const founderEmails = getFounderEmails();
  const founderLimit = parsePositiveInt(
    process.env.PLANNER_AI_DAILY_LIMIT_FOUNDER,
    25
  );
  const paidLimit = parsePositiveInt(
    process.env.PLANNER_AI_DAILY_LIMIT_PAID,
    5
  );

  const normalizedEmail = (userEmail ?? '').trim().toLowerCase();
  const isFounder = Boolean(
    normalizedEmail && founderEmails.includes(normalizedEmail)
  );
  const isPaid = planTier === 'GS_PRO' || planTier === 'COMPLETE_PRO';
  const dailyLimit = isFounder ? founderLimit : paidLimit;

  if (!apiKey) {
    return {
      allowed: false,
      engineReason: 'no_api_key_fallback',
      remainingAiToday: 0,
      dailyLimit,
    };
  }

  let modePermitted = false;
  let grantedReason: 'founder_ai' | 'paid_ai' | 'global_ai' = 'founder_ai';

  if (mode === 'founder_only') {
    modePermitted = isFounder;
    grantedReason = 'founder_ai';
  } else if (mode === 'paid_and_founder') {
    modePermitted = isFounder || isPaid;
    grantedReason = isFounder ? 'founder_ai' : 'paid_ai';
  } else {
    modePermitted = true;
    grantedReason = isFounder
      ? 'founder_ai'
      : isPaid
        ? 'paid_ai'
        : 'global_ai';
  }

  if (!modePermitted) {
    return {
      allowed: false,
      engineReason: 'smart_engine_default',
      remainingAiToday: 0,
      dailyLimit,
    };
  }

  const safeUsed = Math.max(0, usedLlmTodayCount);
  if (safeUsed >= dailyLimit) {
    return {
      allowed: false,
      engineReason: 'quota_reached_fallback',
      remainingAiToday: 0,
      dailyLimit,
    };
  }

  return {
    allowed: true,
    engineReason: grantedReason,
    remainingAiToday: Math.max(0, dailyLimit - safeUsed),
    dailyLimit,
  };
}

// ============================================================================
// Canonical Subject & Baseline Normalization (Zero Drift)
// ============================================================================

const SUBJECT_SLUG_ALIASES: Record<string, string> = {
  'indian-polity': 'indian-polity',
  polity: 'indian-polity',
  'indian-economy': 'indian-economy',
  economy: 'indian-economy',
  'environment-ecology': 'environment-ecology',
  environment: 'environment-ecology',
  geography: 'geography',
  'history-art-culture': 'history-art-culture',
  history: 'history-art-culture',
  'science-technology': 'science-technology',
  'science-tech': 'science-technology',
  science: 'science-technology',
  'international-relations-ca': 'international-relations-ca',
  'international-relations': 'international-relations-ca',
  ir: 'international-relations-ca',
};

export function normalizeCanonicalSubjectSlug(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  const mapped = SUBJECT_SLUG_ALIASES[cleaned] ?? cleaned;
  return CANONICAL_SUBJECT_BY_SLUG.has(mapped) ? mapped : null;
}

function normalizeBaselineLevel(raw: string): SubjectBaselineLevel | null {
  switch (raw.trim().toLowerCase()) {
    case 'not_started':
      return 'not_started';
    case 'reading':
    case 'basic_done':
      return 'basic_done';
    case 'revised_once':
      return 'revised_once';
    case 'pyq_locked':
    case 'strong':
      return 'strong';
    default:
      return null;
  }
}

function getSubjectDisplayName(slug: string): string {
  return CANONICAL_SUBJECT_BY_SLUG.get(slug)?.name ?? slug;
}

// ============================================================================
// Upgraded Rich Deterministic UPSC Engine (Always Available — ₹0 Cost)
// ============================================================================

const SUBJECT_KEYWORD_PATTERNS: Array<{ slug: string; regex: RegExp }> = [
  {
    slug: 'indian-polity',
    regex:
      /\b(polity|laxmikanth|laxmikant|constitution|parliament|fundamental rights|dpsp|judiciary|federalism)\b/i,
  },
  {
    slug: 'indian-economy',
    regex:
      /\b(economy|economics|eco|rbi|budget|monetary|fiscal|inflation|gdp|banking|balance of payments|bop|economic survey)\b/i,
  },
  {
    slug: 'environment-ecology',
    regex:
      /\b(environment|env|ecology|shankar|biodiversity|national park|climate|wildlife|ramsar|wetland)\b/i,
  },
  {
    slug: 'geography',
    regex:
      /\b(geography|geo|mapping|map|atlas|ncert geo|gc leong|rivers|monsoon|physical geo)\b/i,
  },
  {
    slug: 'history-art-culture',
    regex:
      /\b(history|spectrum|modern india|modern history|ancient|medieval|art and culture|art & culture|culture|nitin singhania|freedom struggle)\b/i,
  },
  {
    slug: 'science-technology',
    regex:
      /\b(science|sci[\s&-]*tech|s\s*&\s*t|biotech|isro|space tech|quantum|ai tech|defence tech)\b/i,
  },
  {
    slug: 'international-relations-ca',
    regex:
      /\b(international relations|\bir\b|current affairs|\bca\b|geopolitics|pt\s*365|pt365|monthly magazine)\b/i,
  },
];

const HINGLISH_SIGNAL_REGEX =
  /\b(aaj|kal|din|hai|hain|nahi|nhi|gaya|gayi|gaye|hu|hoon|sirf|bas|bimar|thak|samajh|ghante|ghanta|khatam|mushkil|dar|padh|padhai|karna|chutti|tabiyat|kam|zyada|bahut|lag raha|ho gaya|mat|karo)\b/i;

function detectHinglish(text: string): boolean {
  return HINGLISH_SIGNAL_REGEX.test(text);
}

function extractSubjectsFromMessage(text: string): {
  mentioned: string[];
  avoided: string[];
} {
  const mentionedSet = new Set<string>();
  const avoidedSet = new Set<string>();

  for (const entry of SUBJECT_KEYWORD_PATTERNS) {
    if (entry.regex.test(text)) {
      mentionedSet.add(entry.slug);
    }
  }

  // Detect explicit avoidance like "no economy", "skip history", "economy nahi", "polity mat"
  const lower = text.toLowerCase();
  const avoidTemplates: Array<{ slug: string; tokens: string[] }> = [
    { slug: 'indian-polity', tokens: ['polity', 'laxmikanth'] },
    { slug: 'indian-economy', tokens: ['economy', 'eco'] },
    { slug: 'environment-ecology', tokens: ['environment', 'env', 'ecology'] },
    { slug: 'geography', tokens: ['geography', 'geo'] },
    { slug: 'history-art-culture', tokens: ['history', 'spectrum', 'culture'] },
    { slug: 'science-technology', tokens: ['science', 'sci-tech', 'sci tech'] },
    { slug: 'international-relations-ca', tokens: ['current affairs', 'ir'] },
  ];

  for (const item of avoidTemplates) {
    for (const token of item.tokens) {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const beforeNeg = new RegExp(
        `\\b(no|not|skip|avoid|don't want|dont want|without|hatado)\\s+${escaped}\\b`,
        'i'
      );
      const afterNeg = new RegExp(
        `\\b${escaped}\\s+(nahi|nhi|mat|skip|chodo|rehne do)\\b`,
        'i'
      );
      if (beforeNeg.test(lower) || afterNeg.test(lower)) {
        avoidedSet.add(item.slug);
        mentionedSet.delete(item.slug);
      }
    }
  }

  return {
    mentioned: Array.from(mentionedSet),
    avoided: Array.from(avoidedSet),
  };
}

function extractHoursOverride(text: string): number | null {
  const lower = text.toLowerCase();

  // Word-based Hinglish durations first
  if (/\b(aadha|adha)\s*ghant/i.test(lower)) return 0.75;
  if (/\b(dedh)\s*ghant/i.test(lower)) return 1.5;
  if (/\b(dhai)\s*ghant/i.test(lower)) return 2.5;
  if (/\b(ek)\s*ghant/i.test(lower)) return 1;
  if (/\b(do)\s*ghant/i.test(lower)) return 2;
  if (/\b(teen)\s*ghant/i.test(lower)) return 3;

  // Explicit minutes (e.g., "90 min", "45 mins", "60 minutes")
  const minMatch = lower.match(/\b(\d{2,3})\s*(min|mins|minute|minutes)\b/i);
  if (minMatch) {
    const mins = Number.parseFloat(minMatch[1]);
    if (Number.isFinite(mins) && mins >= 30 && mins <= 480) {
      return Math.round((mins / 60) * 4) / 4;
    }
  }

  // Explicit hours (e.g., "1.5 hr", "2 hours", "1.5h", "2 ghante")
  const hrMatch = lower.match(
    /\b(\d+(?:\.\d+)?)\s*(hr|hrs|hour|hours|h|ghante|ghanta|ghanton)\b/i
  );
  if (hrMatch) {
    const hrs = Number.parseFloat(hrMatch[1]);
    if (Number.isFinite(hrs) && hrs >= 0.5 && hrs <= 12) {
      return Math.min(8, Math.max(0.75, Math.round(hrs * 4) / 4));
    }
  }

  // Contextual high-bandwidth phrases
  if (/\b(full day|chutti|holiday|free today|poora din|pura din)\b/i.test(lower)) {
    return 6;
  }

  return null;
}

export function runDeterministicPlannerMentor(
  ctx: PlannerCheckinContext
): Omit<
  PlannerCheckinResult,
  'usedLlm' | 'engine_mode' | 'engine_reason' | 'remaining_ai_today'
> {
  const msg = ctx.userMessage.trim();
  const lower = msg.toLowerCase();
  const isHinglish = detectHinglish(msg);
  const { mentioned: subjects, avoided: avoidSubjects } =
    extractSubjectsFromMessage(msg);
  const hoursOverride = extractHoursOverride(msg);
  const actions: MentorAction[] = [];

  // Signal flags
  const hasGapSignal =
    /\b(gap|miss|missed|skip|skipped|bimar|beemar|sick|fever|tabiyat|backlog|dar lag raha|piche|peeche|hafta|week off|\d+\s*(din|days?)\s*(se|gap|miss|skip|nahi|nhi|off|se padh))\b/i.test(
      lower
    );

  const hasMockPrepSignal =
    /\b(mock|test|sectional|flt|revise|revision|kal test|kal mock|sirf revise|only revise|revision only)\b/i.test(
      lower
    );

  const hasCompletedSignal =
    /\b(ho gaya|ho gya|complete|completed|done|khatam|finish|finished|sirf pyq|only pyq|pyq only|pyq mode)\b/i.test(
      lower
    );

  const hasStruggleSignal =
    /\b(samajh nahi|samajh nh|tough|mushkil|hard|weak|slow|boring|stuck|confused|nahi ban raha|problem in|struggling|dar lagta)\b/i.test(
      lower
    );

  const hasLowTimeOrTiredSignal =
    /\b(tired|thak|thaka|fatigue|exhausted|low energy|headache|sar dard|neend|kam time|less time|busy|office|travel|overwhelmed|burnout)\b/i.test(
      lower
    ) ||
    (hoursOverride !== null && hoursOverride <= 2.5);

  const hasDeepSignal =
    (hoursOverride !== null && hoursOverride >= 5.5) ||
    /\b(deep|full throttle|high energy|extra study|chutti|full day)\b/i.test(
      lower
    );

  const hasCsatSignal = /\b(csat|maths|quant|comprehension|passage)\b/i.test(
    lower
  );

  // Secondary CSAT toggle whenever explicitly mentioned
  if (hasCsatSignal) {
    const disableCsat =
      /\b(off|disable|remove|hatado|band|stop|no csat|skip csat)\b/i.test(
        lower
      );
    actions.push({ type: 'toggle_csat_shield', enabled: !disableCsat });
  }

  let intent: PlannerCheckinIntent = 'general_guidance';
  let mentorReply = '';

  const subjectNamesText = subjects.map(getSubjectDisplayName).join(' & ');

  // 1. Missed Days / Gap / Sickness
  if (hasGapSignal) {
    intent = 'missed_days_gap';
    const overrideHours = hoursOverride ?? 1;
    const energyMode: EnergyMode = overrideHours <= 1.25 ? 'warmup' : 'light';
    actions.push({
      type: 'set_today_override',
      energy_mode: energyMode,
      hours_override: overrideHours,
      ...(subjects.length > 0 ? { focus_subjects: subjects } : {}),
      ...(avoidSubjects.length > 0 ? { avoid_subjects: avoidSubjects } : {}),
      mentor_note: 'Zero-guilt re-entry: missed days absorbed, momentum first.',
    });
    actions.push({ type: 'trigger_smart_rebalance' });

    mentorReply = isHinglish
      ? `Bilkul tension mat lo — Prelims prep mein 2–3 din ka gap normal hai, aur backlog jamane se sirf burnout hota hai. Maine missed days ko silently remaining ${ctx.todaySummary.daysLeft} din mein absorb kar diya hai aur aaj ka plan calm ${Math.round(overrideHours * 60)}-min Warm-Up par shift kar diya hai. Aaj bas rhythm wapas pakdo — kal se normal pace chalega.`
      : `Completely normal in Prelims prep — trying to cram missed hours only triggers burnout. I've silently absorbed the gap across your remaining ${ctx.todaySummary.daysLeft} days and shifted today to a calm ${Math.round(overrideHours * 60)}-minute Warm-Up so you rebuild momentum cleanly without any overdue clutter.`;
  }
  // 2. Mock / Test Prep Focus
  else if (hasMockPrepSignal) {
    intent = 'mock_prep_focus';
    actions.push({
      type: 'set_today_override',
      energy_mode: 'revision_only',
      ...(hoursOverride !== null ? { hours_override: hoursOverride } : {}),
      ...(subjects.length > 0 ? { focus_subjects: subjects } : {}),
      ...(avoidSubjects.length > 0 ? { avoid_subjects: avoidSubjects } : {}),
      mentor_note:
        subjects.length > 0
          ? `Revision-only focus locked for ${subjectNamesText}.`
          : 'Revision-only mode locked ahead of mock/test.',
    });

    if (subjects.length > 0) {
      mentorReply = isHinglish
        ? `Done — aaj ka queue 100% Revision-Only par shift kar diya hai aur ${subjectNamesText} ke high-yield Tier-1 pillars + PYQ locks top par laga diye hain. Naye static chapters aaj pause hain taaki mock se pehle active recall aur -0.66 traps sharp rahein.`
        : `Locked in — today is now strictly Revision-Only with ${subjectNamesText} Tier-1 pillars and PYQ drills prioritized at the top. Zero new static chapters today so your recall and -0.66 elimination stay sharp for the test.`;
    } else {
      mentorReply = isHinglish
        ? `Done — aaj ka queue Revision-Only mode par set kar diya hai (0 new static topics). Aaj sirf already-read pillars ka PYQ recall, Mistake Vault surgery aur quick mapping karenge taaki test mein silly traps na hon.`
        : `Switched today strictly to Revision-Only mode (0 new static chapters). Focus on active PYQ recall, Mistake Vault traps, and quick mapping anchors to sharpen accuracy before your test.`;
    }
  }
  // 3. Subject Completed / PYQ-Only
  else if (hasCompletedSignal && subjects.length > 0) {
    intent = 'subject_completed';
    for (const slug of subjects) {
      actions.push({
        type: 'update_subject_baseline',
        subject_slug: slug,
        level: 'revised_once',
      });
      actions.push({
        type: 'set_subject_pace',
        subject_slug: slug,
        pace: 'pyq_only',
      });
    }
    if (hoursOverride !== null || avoidSubjects.length > 0) {
      actions.push({
        type: 'set_today_override',
        energy_mode:
          hoursOverride !== null && hoursOverride <= 1
            ? 'warmup'
            : hoursOverride !== null && hoursOverride <= 2.5
              ? 'light'
              : ctx.todaySummary.activeEnergyMode,
        ...(hoursOverride !== null ? { hours_override: hoursOverride } : {}),
        ...(avoidSubjects.length > 0 ? { avoid_subjects: avoidSubjects } : {}),
        mentor_note: `${subjectNamesText} switched to PYQ-Only verification.`,
      });
    }

    mentorReply = isHinglish
      ? `Badhiya progress! ${subjectNamesText} ko Revised baseline par upgrade karke PYQ-Only mode par switch kar diya hai. Ab textbook dobara padhne ka time waste nahi hoga — sidha timed PYQs aur 50-50 trap locks milenge taaki ≥70% truth verification seal ho.`
      : `Solid milestone — I've updated ${subjectNamesText} to Revised Once and switched its pace to PYQ-Only. We'll skip textbook re-reading from here and route straight to timed PYQ trap locks until ≥70% accuracy is verified.`;
  }
  // 4. Subject Struggle / Slow Down
  else if (hasStruggleSignal && subjects.length > 0) {
    intent = 'subject_struggle';
    for (const slug of subjects) {
      actions.push({
        type: 'set_subject_pace',
        subject_slug: slug,
        pace: 'slow',
      });
    }
    actions.push({
      type: 'set_today_override',
      energy_mode:
        hoursOverride !== null && hoursOverride <= 2.5
          ? 'light'
          : ctx.todaySummary.activeEnergyMode,
      ...(hoursOverride !== null ? { hours_override: hoursOverride } : {}),
      ...(avoidSubjects.length > 0 ? { avoid_subjects: avoidSubjects } : {}),
      mentor_note: `${subjectNamesText} slowed to single bite-sized Tier-1 foundations.`,
    });

    mentorReply = isHinglish
      ? `Samajh gaya — ${subjectNamesText} ko Slow Pace par set kar diya hai. Ab ek din mein iska sirf 1 bite-sized Tier-1 micro-theme aayega (+15m buffer + 5-bullet anchor notes ke saath), aur complementary subject ke saath pair hoga taaki overload na lage.`
      : `Got it — I've switched ${subjectNamesText} to Slow Pace. You'll get at most one bite-sized Tier-1 foundation from it per day with an extra 15-minute buffer and 5-bullet anchor notes before attempting 5 PYQs.`;
  }
  // 5. Low Energy / Tired / Limited Time (or Deep Day)
  else if (hasLowTimeOrTiredSignal || hasDeepSignal || avoidSubjects.length > 0) {
    intent = 'low_time_or_tired';
    let energyMode: EnergyMode = 'light';
    if (hasDeepSignal && !hasLowTimeOrTiredSignal) {
      energyMode = 'deep';
    } else if (hoursOverride !== null && hoursOverride <= 1) {
      energyMode = 'warmup';
    } else if (hoursOverride !== null && hoursOverride <= 2.5) {
      energyMode = 'light';
    } else if (hasLowTimeOrTiredSignal) {
      energyMode = 'light';
    } else {
      energyMode = ctx.todaySummary.activeEnergyMode;
    }

    const effectiveHours =
      hoursOverride ??
      (energyMode === 'warmup'
        ? 1
        : energyMode === 'light'
          ? 2
          : energyMode === 'deep'
            ? 6
            : undefined);

    actions.push({
      type: 'set_today_override',
      energy_mode: energyMode,
      ...(effectiveHours !== undefined
        ? { hours_override: effectiveHours }
        : {}),
      ...(subjects.length > 0 ? { focus_subjects: subjects } : {}),
      ...(avoidSubjects.length > 0 ? { avoid_subjects: avoidSubjects } : {}),
      mentor_note:
        energyMode === 'deep'
          ? 'Deep bandwidth unlocked — extra Tier-1 sprint added.'
          : 'Protected energy today with low-fatigue high-yield recall.',
    });

    const minsLabel =
      effectiveHours !== undefined
        ? `${Math.round(effectiveHours * 60)} min`
        : 'today';

    if (energyMode === 'deep') {
      mentorReply = isHinglish
        ? `Aaj ka extra time smartly use karte hain — queue ko Deep Mode (${minsLabel}) par upgrade kar diya hai. Extra Tier-1 core slot add ho gaya hai without repeating heavy subjects back-to-back.`
        : `Good window to push forward — I've switched today to Deep Mode (${minsLabel}) with an extra Tier-1 core slot interleaved cleanly so you get high output without subject fatigue.`;
    } else {
      mentorReply = isHinglish
        ? `Done — aaj ke liye ${energyMode === 'warmup' ? 'Warm-Up' : 'Light Mode'} (${minsLabel}) active kar diya hai. Heavy new static reading aaj hata di hai; sirf low-fatigue revision, Mistake Vault aur quick mapping rakha hai taaki continuity bane bina thakaan ke.`
        : `Adjusted — today is set to ${energyMode === 'warmup' ? 'Warm-Up' : 'Light Mode'} (${minsLabel}). Heavy new reading is swapped out for low-fatigue revision, Mistake Recall, and quick mapping so you protect daily continuity without burnout.`;
    }
  }
  // 6. Subject-focused nudge without explicit mock/completed/struggle keyword
  else if (subjects.length > 0) {
    intent = 'mock_prep_focus';
    actions.push({
      type: 'set_today_override',
      energy_mode: ctx.todaySummary.activeEnergyMode,
      ...(hoursOverride !== null ? { hours_override: hoursOverride } : {}),
      focus_subjects: subjects,
      mentor_note: `Prioritized ${subjectNamesText} in today's slots.`,
    });

    mentorReply = isHinglish
      ? `Done — aaj ke queue mein ${subjectNamesText} ko priority par la diya hai. Pehle iske unverified Tier-1 micro-themes aur linked PYQs lock karo, phir Mistake Vault aur Atlas anchor complete kar lena.`
      : `Updated — I've prioritized ${subjectNamesText} in today's queue. Lock its highest-yield unverified Tier-1 micro-themes and linked PYQs first, then close with Mistake Recall and your Atlas anchor.`;
  }
  // 7. Data-Backed General UPSC Guidance
  else {
    intent = 'general_guidance';
    const {
      daysLeft,
      tier1Locked,
      tier1Total,
      dueVaultCount,
      falseConfidenceCount,
    } = ctx.todaySummary;

    if (hasCsatSignal) {
      const disableCsat =
        /\b(off|disable|remove|hatado|band|stop|no csat|skip csat)\b/i.test(
          lower
        );
      mentorReply = disableCsat
        ? isHinglish
          ? 'CSAT Shield aaj ke queue se off kar diya hai. Jab bhi 15-min daily safety block wapas chahiye ho, bas bol dena.'
          : 'Turned off the daily 15-min CSAT Shield block for now. Just tell me whenever you want to re-enable it.'
        : isHinglish
          ? `CSAT Shield on kar diya hai — ab roz 15 min ka calm RC + Quant block queue mein rahega taaki 66.67/200 qualifying floor safe rahe bina GS-1 ko disturb kiye.`
          : `CSAT Shield is now active — a crisp 15-minute RC + Quant guardrail is added to your daily queue so your 66.67/200 qualifying floor stays protected.`;
    } else if (falseConfidenceCount > 0) {
      mentorReply = isHinglish
        ? `Abhi Prelims mein ${daysLeft} din baaki hain aur aapke ${tier1Locked}/${tier1Total} Tier-1 pillars locked hain. Sabse bada score lever abhi aapke ${falseConfidenceCount} False-Confidence leaks aur ${dueVaultCount} due Mistake Vault items hain — pehle unhe plug karo, har fix seedha +2.66 net swing deta hai.`
        : `With ${daysLeft} days to Prelims and ${tier1Locked}/${tier1Total} Tier-1 pillars locked, your fastest mark gain right now is fixing ${falseConfidenceCount} False-Confidence leak${falseConfidenceCount === 1 ? '' : 's'} and clearing ${dueVaultCount} due Mistake Vault item${dueVaultCount === 1 ? '' : 's'} — each fixed trap is a +2.66 mark swing.`;
    } else {
      mentorReply = isHinglish
        ? `Aapke paas ${daysLeft} din hain aur ${tier1Locked}/${tier1Total} Tier-1 Cutoff Pillars locked hain (${dueVaultCount} Mistake Vault cards due). Aaj ka sabse high-ROI rule: Slot 1 ka PYQ lock ≥70% accuracy par seal karo aur 50-50 blind guesses avoid karo. Kuch badalna ho (kam time, kal mock, ya koi tough subject), seedha batao.`
        : `You have ${daysLeft} days left with ${tier1Locked}/${tier1Total} Tier-1 Cutoff Pillars locked and ${dueVaultCount} due Mistake Vault card${dueVaultCount === 1 ? '' : 's'}. Highest-ROI play today: lock Slot 1 at ≥70% PYQ accuracy and protect your -0.66 margin. Tell me anytime if your hours, energy, or subject focus changes.`;
    }
  }

  return {
    intent,
    mentor_reply: mentorReply,
    actions,
  };
}

// ============================================================================
// Primary Path — Live Gemini Mentor (STRICTLY Env-Gated & Runtime-Validated)
// ============================================================================

const GeminiActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('set_today_override'),
    energy_mode: z.enum(['light', 'normal', 'deep', 'warmup', 'revision_only']),
    hours_override: z.number().min(0.5).max(10).optional(),
    focus_subjects: z.array(z.string()).max(4).optional(),
    avoid_subjects: z.array(z.string()).max(4).optional(),
    mentor_note: z.string().max(180).optional(),
  }),
  z.object({
    type: z.literal('update_subject_baseline'),
    subject_slug: z.string().min(1).max(64),
    level: z.enum([
      'not_started',
      'reading',
      'basic_done',
      'revised_once',
      'pyq_locked',
      'strong',
    ]),
  }),
  z.object({
    type: z.literal('set_subject_pace'),
    subject_slug: z.string().min(1).max(64),
    pace: z.enum(['slow', 'normal', 'pyq_only']),
  }),
  z.object({
    type: z.literal('trigger_smart_rebalance'),
  }),
  z.object({
    type: z.literal('toggle_csat_shield'),
    enabled: z.boolean(),
  }),
]);

const GeminiMentorResponseSchema = z.object({
  intent: z.enum([
    'low_time_or_tired',
    'missed_days_gap',
    'mock_prep_focus',
    'subject_struggle',
    'subject_completed',
    'general_guidance',
  ]),
  mentor_reply: z.string().trim().min(10).max(900),
  actions: z.array(GeminiActionSchema).max(6).default([]),
});

function sanitizeGeminiActions(
  rawActions: z.infer<typeof GeminiMentorResponseSchema>['actions']
): MentorAction[] {
  const clean: MentorAction[] = [];

  for (const act of rawActions) {
    if (act.type === 'set_today_override') {
      const focus = (act.focus_subjects ?? [])
        .map(normalizeCanonicalSubjectSlug)
        .filter((s): s is string => s !== null);
      const avoid = (act.avoid_subjects ?? [])
        .map(normalizeCanonicalSubjectSlug)
        .filter((s): s is string => s !== null);
      clean.push({
        type: 'set_today_override',
        energy_mode: act.energy_mode,
        ...(typeof act.hours_override === 'number'
          ? {
              hours_override: Math.min(
                8,
                Math.max(0.75, Math.round(act.hours_override * 4) / 4)
              ),
            }
          : {}),
        ...(focus.length > 0 ? { focus_subjects: Array.from(new Set(focus)) } : {}),
        ...(avoid.length > 0 ? { avoid_subjects: Array.from(new Set(avoid)) } : {}),
        ...(act.mentor_note ? { mentor_note: act.mentor_note.trim() } : {}),
      });
    } else if (act.type === 'update_subject_baseline') {
      const slug = normalizeCanonicalSubjectSlug(act.subject_slug);
      const level = normalizeBaselineLevel(act.level);
      if (slug && level) {
        clean.push({
          type: 'update_subject_baseline',
          subject_slug: slug,
          level,
        });
      }
    } else if (act.type === 'set_subject_pace') {
      const slug = normalizeCanonicalSubjectSlug(act.subject_slug);
      if (slug) {
        clean.push({
          type: 'set_subject_pace',
          subject_slug: slug,
          pace: act.pace,
        });
      }
    } else if (act.type === 'trigger_smart_rebalance') {
      clean.push({ type: 'trigger_smart_rebalance' });
    } else if (act.type === 'toggle_csat_shield') {
      clean.push({ type: 'toggle_csat_shield', enabled: act.enabled });
    }
  }

  return clean;
}

async function invokeGeminiPlannerMentor(
  ctx: PlannerCheckinContext
): Promise<Omit<
  PlannerCheckinResult,
  'usedLlm' | 'engine_mode' | 'engine_reason' | 'remaining_ai_today'
> | null> {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) return null;

  // CRITICAL MODEL RULE: Always resolve dynamically, never hardcode gemini-2.5-flash
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const systemPrompt = [
    'You are SahiTick, a calm, sharp, deeply experienced UPSC CSE Prelims mentor.',
    'Analyze the aspirant check-in and return STRICT JSON only (no markdown fences) matching this exact schema:',
    '{',
    '  "intent": "low_time_or_tired" | "missed_days_gap" | "mock_prep_focus" | "subject_struggle" | "subject_completed" | "general_guidance",',
    '  "mentor_reply": "2-4 concise, grounded sentences matching user English or Hinglish tone, explaining what you adjusted and why it protects their Prelims cutoff. Never cheesy or generic.",',
    '  "actions": [',
    '    { "type": "set_today_override", "energy_mode": "light"|"normal"|"deep"|"warmup"|"revision_only", "hours_override"?: number, "focus_subjects"?: string[], "avoid_subjects"?: string[], "mentor_note"?: string },',
    '    { "type": "update_subject_baseline", "subject_slug": string, "level": "not_started"|"reading"|"revised_once"|"pyq_locked" },',
    '    { "type": "set_subject_pace", "subject_slug": string, "pace": "slow"|"normal"|"pyq_only" },',
    '    { "type": "trigger_smart_rebalance" },',
    '    { "type": "toggle_csat_shield", "enabled": boolean }',
    '  ]',
    '}',
    'Valid canonical subject_slug values ONLY:',
    'indian-polity, indian-economy, environment-ecology, geography, history-art-culture, science-technology, international-relations-ca.',
    'Rules: For missed days/sick -> warmup + trigger_smart_rebalance. For tomorrow mock/test -> revision_only + focus_subjects. For subject done -> update_subject_baseline(revised_once) + set_subject_pace(pyq_only). For tough/slow subject -> set_subject_pace(slow). For low time/tired -> light or warmup + hours_override.',
  ].join('\n');

  const userPayload = JSON.stringify({
    todayIST: ctx.todayIST,
    userMessage: ctx.userMessage,
    gapDays: ctx.gapDays,
    activeSubjects: ctx.activeSubjects,
    currentPlan: {
      target_exam_date: ctx.currentPlan.target_exam_date,
      daily_hours: ctx.currentPlan.daily_hours,
      attempt_stage: ctx.currentPlan.attempt_stage,
      mock_score_band: ctx.currentPlan.mock_score_band ?? 'not_taken',
      csat_shield_enabled: ctx.currentPlan.csat_shield_enabled,
      subject_baselines: ctx.currentPlan.subject_baselines,
      pace_preferences: ctx.currentPlan.pace_preferences ?? {},
    },
    todaySummary: ctx.todaySummary,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPayload }],
          },
        ],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 450,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      return null;
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) {
      return null;
    }

    const cleanedText = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsedJson: unknown = JSON.parse(cleanedText);
    const validated = GeminiMentorResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return null;
    }

    return {
      intent: validated.data.intent,
      mentor_reply: validated.data.mentor_reply,
      actions: sanitizeGeminiActions(validated.data.actions),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ============================================================================
// Unified Check-In Orchestrator (Gated AI -> Zero-Cost Smart Engine Fallback)
// ============================================================================

export async function processPlannerCheckin(params: {
  context: PlannerCheckinContext;
  userEmail: string | null | undefined;
  planTier: PlanTier | null | undefined;
  usedLlmTodayCount: number;
}): Promise<PlannerCheckinResult> {
  const { context, userEmail, planTier, usedLlmTodayCount } = params;

  const access = evaluatePlannerAiAccess({
    userEmail,
    planTier,
    usedLlmTodayCount,
  });

  if (access.allowed) {
    const geminiResult = await invokeGeminiPlannerMentor(context);
    if (geminiResult) {
      return {
        ...geminiResult,
        usedLlm: true,
        engine_mode: 'ai',
        engine_reason: access.engineReason,
        remaining_ai_today: Math.max(0, access.remainingAiToday - 1),
      };
    }
  }

  // Seamless ₹0 Deterministic Engine (never errors out or returns 403/429)
  const deterministic = runDeterministicPlannerMentor(context);
  return {
    ...deterministic,
    usedLlm: false,
    engine_mode: 'smart_rules',
    engine_reason: access.allowed ? 'smart_engine_default' : access.engineReason,
    remaining_ai_today: access.remainingAiToday,
  };
}

// ============================================================================
// Pure Action Applicator & Human-Readable Applied-Changes Formatter
// ============================================================================

function formatEnergyLabel(mode: EnergyMode): string {
  switch (mode) {
    case 'warmup':
      return 'Warm-Up Mode';
    case 'light':
      return 'Light Mode';
    case 'deep':
      return 'Deep Mode';
    case 'revision_only':
      return 'Revision-Only Mode';
    case 'normal':
    default:
      return 'Normal Rhythm';
  }
}

export function applyMentorActionsToPlan(params: {
  plan: UserStudyPlan;
  actions: MentorAction[];
  todayIST: string;
  nowIso: string;
}): {
  nextPlan: UserStudyPlan;
  appliedChanges: string[];
  didRebalance: boolean;
} {
  const { plan, actions, todayIST, nowIso } = params;

  let nextOverride: TodayOverride | null =
    plan.today_override && plan.today_override.date === todayIST
      ? { ...plan.today_override }
      : null;

  const nextBaselines: Record<string, SubjectBaselineLevel> = {
    ...plan.subject_baselines,
  };
  const nextPace: Record<string, SubjectPace> = {
    ...(plan.pace_preferences ?? {}),
  };
  let nextCsat = plan.csat_shield_enabled;
  let nextRebalancedAt = plan.last_rebalanced_at;
  let didRebalance = false;

  const changesSet = new Set<string>();

  for (const act of actions) {
    if (act.type === 'set_today_override') {
      const preservedCompleted =
        nextOverride &&
        nextOverride.date === todayIST &&
        Array.isArray(nextOverride.completed_slot_ids) &&
        nextOverride.completed_slot_ids.length > 0
          ? nextOverride.completed_slot_ids
          : undefined;
      nextOverride = {
        date: todayIST,
        energy_mode: act.energy_mode,
        ...(act.hours_override !== undefined
          ? { hours_override: act.hours_override }
          : {}),
        ...(act.focus_subjects && act.focus_subjects.length > 0
          ? { focus_subjects: act.focus_subjects }
          : {}),
        ...(act.avoid_subjects && act.avoid_subjects.length > 0
          ? { avoid_subjects: act.avoid_subjects }
          : {}),
        ...(act.mentor_note ? { mentor_note: act.mentor_note } : {}),
        ...(preservedCompleted ? { completed_slot_ids: preservedCompleted } : {}),
      };

      const minsTag =
        act.hours_override !== undefined
          ? ` (${Math.round(act.hours_override * 60)}m)`
          : '';
      changesSet.add(`${formatEnergyLabel(act.energy_mode)}${minsTag}`);

      if (act.focus_subjects && act.focus_subjects.length > 0) {
        changesSet.add(
          `Focus: ${act.focus_subjects.map(getSubjectDisplayName).join(', ')}`
        );
      }
      if (act.avoid_subjects && act.avoid_subjects.length > 0) {
        changesSet.add(
          `Paused today: ${act.avoid_subjects.map(getSubjectDisplayName).join(', ')}`
        );
      }
    } else if (act.type === 'update_subject_baseline') {
      nextBaselines[act.subject_slug] = act.level;
      const label =
        act.level === 'strong'
          ? 'Strong'
          : act.level === 'revised_once'
            ? 'Revised 1×'
            : act.level === 'basic_done'
              ? 'Basic Read'
              : 'Not Started';
      changesSet.add(
        `${getSubjectDisplayName(act.subject_slug)} baseline → ${label}`
      );
    } else if (act.type === 'set_subject_pace') {
      nextPace[act.subject_slug] = act.pace;
      const paceLabel =
        act.pace === 'pyq_only'
          ? 'PYQ-Only'
          : act.pace === 'slow'
            ? 'Slow Pace'
            : 'Normal Pace';
      changesSet.add(
        `${getSubjectDisplayName(act.subject_slug)} → ${paceLabel}`
      );
    } else if (act.type === 'trigger_smart_rebalance') {
      nextRebalancedAt = nowIso;
      didRebalance = true;
      changesSet.add('Smart Rebalance applied');
    } else if (act.type === 'toggle_csat_shield') {
      nextCsat = act.enabled;
      changesSet.add(act.enabled ? 'CSAT Shield enabled' : 'CSAT Shield paused');
    }
  }

  return {
    nextPlan: {
      ...plan,
      today_override: nextOverride,
      subject_baselines: nextBaselines,
      pace_preferences: nextPace,
      csat_shield_enabled: nextCsat,
      last_rebalanced_at: nextRebalancedAt,
      last_active_at: nowIso,
    },
    appliedChanges: Array.from(changesSet),
    didRebalance,
  };
}
