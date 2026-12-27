'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  buildOAuthCallbackUrl,
  sanitizeReturnTo,
} from '@/lib/authRedirect';
import { GUEST_FREE_QUESTION_LIMIT } from '@/lib/guestGate';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';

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

  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const currentUrlPath =
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '/explore';
  const safeReturnPath = sanitizeReturnTo(
    returnPath ?? currentUrlPath,
    '/explore'
  );

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    if (!isSupabaseConfigured) {
      setErrorMsg(
        isHi
          ? 'Google साइन-इन अभी इस वातावरण में कॉन्फ़िगर नहीं है।'
          : 'Google sign-in is not configured in this environment.'
      );
      return;
    }

    const client = getSupabaseBrowserClient();
    if (!client) {
      setErrorMsg(
        isHi
          ? 'ऑथेंटिकेशन क्लाइंट लोड नहीं हो सका।'
          : 'Unable to initialize sign-in right now. Please try again.'
      );
      return;
    }

    setOauthLoading(true);
    try {
      onBeforeAuthRedirect?.();
      const redirectTo = buildOAuthCallbackUrl(
        window.location.origin,
        safeReturnPath
      );
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setOauthLoading(false);
      }
    } catch {
      setErrorMsg(
        isHi
          ? 'Google साइन-इन शुरू करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Could not start Google sign-in. Please try again.'
      );
      setOauthLoading(false);
    }
  };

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

        {/* Error Alert (if OAuth fails) */}
        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3 py-2 text-xs text-[#991B1B] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary CTA: Continue with Google */}
        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={oauthLoading}
            onClick={() => void handleGoogleSignIn()}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#14532D] px-4 py-3 text-sm font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.99] disabled:opacity-60 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5">
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              </span>
            )}
            <span className={langFont}>
              {oauthLoading
                ? isHi
                  ? 'Google पर जा रहे हैं…'
                  : 'Redirecting to Google…'
                : isHi
                  ? 'Google के साथ जारी रखें'
                  : 'Continue with Google'}
            </span>
          </button>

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
