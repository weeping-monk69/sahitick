import { isSuperAdminProfile } from '@/lib/accessControl';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';
import type { ExploreModeTab, YearFilterValue } from '@/types/explore';

export const GUEST_ATTEMPTS_STORAGE_KEY = 'sahitick_guest_attempts';
export const GUEST_FREE_QUESTION_LIMIT = 5;

const GUEST_RESUME_STORAGE_KEY = 'sahitick_guest_resume_v1';
const GUEST_RESUME_TTL_MS = 30 * 60 * 1000; // 30 minutes

export type GuestResumeState =
  | {
      route: '/explore';
      subjectId?: string | null;
      microThemeId?: string | null;
      themeId?: string | null;
      mode: ExploreModeTab;
      yearFilter: YearFilterValue;
      questionIndex: number;
      questionId?: string | null;
      savedAt: number;
    }
  | {
      route: '/mapping';
      workspaceMode: 'EXPLORE' | 'RECALL';
      recallSubTab?: 'FLASHCARD' | 'ORDER_DRILL' | 'PYQ_QUIZ';
      atlasTab?: string;
      locationId?: string | null;
      questionIndex?: number;
      savedAt: number;
    };

/**
 * Returns true ONLY for logged-out guest visitors when Supabase auth is active.
 * Never returns true for signed-in Supabase users or super-admin (`anmoly72@gmail.com`).
 */
export function isGuestVisitor(
  profile: Profile | null | undefined,
  profileSource: 'supabase' | 'local'
): boolean {
  if (!isSupabaseConfigured) return false;
  if (isSuperAdminProfile(profile)) return false;
  if (profileSource === 'supabase' && profile !== null) return false;
  return true;
}

/** Read unique guest-attempted question IDs from localStorage safely. */
export function getGuestAttemptedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_ATTEMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
        seen.add(item);
        ids.push(item);
      }
    }
    return ids;
  } catch {
    return [];
  }
}

export function getGuestAttemptCount(): number {
  return getGuestAttemptedIds().length;
}

/**
 * Record a guest question attempt by unique ID.
 * Returns the updated total count of unique questions attempted by this guest.
 */
export function recordGuestAttempt(questionKey: string): number {
  if (typeof window === 'undefined' || !questionKey) return 0;
  const existing = getGuestAttemptedIds();
  if (existing.includes(questionKey)) {
    return existing.length;
  }
  const updated = [...existing, questionKey];
  try {
    window.localStorage.setItem(
      GUEST_ATTEMPTS_STORAGE_KEY,
      JSON.stringify(updated)
    );
  } catch {
    // Ignore storage quota errors in restricted/private contexts
  }
  return updated.length;
}

/**
 * Returns true when a guest has already experienced the 5 free questions
 * and is now attempting a 6th distinct question.
 */
export function shouldTriggerGuestSignInGate(questionKey: string): boolean {
  if (!questionKey) return false;
  const existing = getGuestAttemptedIds();
  if (existing.includes(questionKey)) return false;
  return existing.length >= GUEST_FREE_QUESTION_LIMIT;
}

export function saveGuestResumeState(state: GuestResumeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_RESUME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-blocking
  }
}

export function consumeGuestResumeState<T extends GuestResumeState['route']>(
  expectedRoute: T
): Extract<GuestResumeState, { route: T }> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GUEST_RESUME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestResumeState;
    if (
      !parsed ||
      parsed.route !== expectedRoute ||
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > GUEST_RESUME_TTL_MS
    ) {
      window.localStorage.removeItem(GUEST_RESUME_STORAGE_KEY);
      return null;
    }
    window.localStorage.removeItem(GUEST_RESUME_STORAGE_KEY);
    return parsed as Extract<GuestResumeState, { route: T }>;
  } catch {
    return null;
  }
}
