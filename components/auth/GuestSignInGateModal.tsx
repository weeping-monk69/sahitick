'use client';

import React from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { sanitizeReturnTo } from '@/lib/authRedirect';
import { GUEST_FREE_QUESTION_LIMIT } from '@/lib/guestGate';

interface GuestSignInGateModalProps {
  open: boolean;
  onClose: () => void;
  /** Internal path + query string (e.g., `/explore?microTheme=preamble&resume=1`) to return to directly after sign-in. */
  returnPath?: string;
  /** Optional callback run right before OAuth navigation to save exact question resume state. */
  onBeforeAuthRedirect?: () => void;
  attemptedCount?: number;
  customBadge?: string;
  customTitle?: string;
  customSubtitle?: string;
}

export default function GuestSignInGateModal({
  open,
  onClose,
  returnPath,
  onBeforeAuthRedirect,
  attemptedCount = GUEST_FREE_QUESTION_LIMIT,
  customBadge,
  customTitle,
  customSubtitle,
}: GuestSignInGateModalProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const displayFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  if (!open) return null;

  const currentUrlPath =
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '/explore';
  const safeReturnPath = sanitizeReturnTo(
    returnPath ?? currentUrlPath,
    '/explore'
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A1815]/55 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-gate-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_24px_64px_rgba(26,24,21,0.28)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Editorial Top Accent Strip */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#14532D] via-[#2F7D55] to-[#B45309] dark:from-[#34A876] dark:via-[#6EE7B7] dark:to-[#D99B43]"
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={isHi ? 'बंद करें' : 'Close'}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Warm Status Pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/25 bg-[#14532D]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
          <Sparkles className="h-3 w-3" />
          {customBadge ??
            (isHi
              ? `निःशुल्क खाता · ${Math.min(attemptedCount, GUEST_FREE_QUESTION_LIMIT)}/${GUEST_FREE_QUESTION_LIMIT} निःशुल्क प्रश्न पूर्ण`
              : `FREE ACCOUNT · ${Math.min(attemptedCount, GUEST_FREE_QUESTION_LIMIT)}/${GUEST_FREE_QUESTION_LIMIT} FREE QUESTIONS TRIED`)}
        </div>

        {/* Headline */}
        <h2
          id="guest-gate-title"
          className={`mt-4 text-2xl leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${displayFont}`}
        >
          {customTitle ??
            (isHi
              ? 'अभ्यास जारी रखने के लिए साइन इन करें — यह निःशुल्क है'
              : "Sign in to keep practicing — it's free")}
        </h2>

        {/* Subtitle */}
        <p
          className={`mt-2.5 text-sm leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
        >
          {customSubtitle ??
            (isHi
              ? 'अपनी PYQ प्रगति, सटीकता बनाम संभावित स्कोर और ऑटो मिस्टेक वॉल्ट को सभी डिवाइस पर सुरक्षित रखें।'
              : 'Save your PYQ progress, Accuracy vs Potential score, and Auto Mistake Vault across devices.')}
        </p>

        {/* Calm Editorial Value Points */}
        <div className="mt-5 space-y-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/85 p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
          <div className="flex items-start gap-2.5 text-xs text-[#1A1815] dark:text-[#E5DFD3]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
            <span className={langFont}>
              {isHi
                ? 'स्टेटमेंट-लेवल रीडिंग ट्रैकर व 50-50 एलिमिनेशन प्रगति सुरक्षित रहेगी'
                : 'Keep every Reading Tracker & 50-50 Elimination session synced'}
            </span>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-[#1A1815] dark:text-[#E5DFD3]">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
            <span className={langFont}>
              {isHi
                ? 'सटीकता बनाम संभावित स्कोर (Accuracy vs Potential) ऑडिट रिपोर्ट देखें'
                : 'Unlock your Accuracy vs Potential negative-marking score audit'}
            </span>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-[#1A1815] dark:text-[#E5DFD3]">
            <BookmarkCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
            <span className={langFont}>
              {isHi
                ? 'गलत उत्तर सीधे आपके ऑटो मिस्टेक वॉल्ट में जुड़ेंगे — बिल्कुल मुफ़्त'
                : 'Wrong answers auto-save to your personal Mistake Vault for revision'}
            </span>
          </div>
        </div>

        {/* Primary CTA: Continue with Google (GIS) */}
        <div className="mt-6 space-y-3">
          <GoogleSignInButton
            redirectTo={safeReturnPath}
            onBeforeRedirect={onBeforeAuthRedirect}
            forceHardReload
          />

          <div className="flex flex-col items-center gap-2 pt-1 text-center">
            <p
              className={`text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
            >
              {isHi
                ? 'नए यूज़र का निःशुल्क खाता अपने-आप बनेगा · पुराने यूज़र तुरंत साइन इन होंगे'
                : 'New here? Free account created automatically · Returning? Instant sign-in'}
            </p>

            <button
              type="button"
              onClick={onClose}
              className={`text-[11px] text-[#7A7367] transition hover:text-[#1A1815] dark:text-[#8E8679] dark:hover:text-[#F3EFE6] ${langFont}`}
            >
              {isHi
                ? 'पिछले प्रश्न की समीक्षा करें'
                : 'Go back and review previous questions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
