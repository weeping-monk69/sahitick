'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { sanitizeReturnTo } from '@/lib/authRedirect';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';

interface GoogleCredentialResponse {
  credential: string;
  select_by?: string;
  clientId?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  nonce?: string;
  ux_mode?: 'popup' | 'redirect';
  use_fedcm_for_prompt?: boolean;
  auto_select?: boolean;
  context?: 'signin' | 'signup' | 'use';
  itp_support?: boolean;
}

interface GsiButtonConfiguration {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

interface GoogleAccountsId {
  initialize: (config: GoogleIdConfiguration) => void;
  renderButton: (
    parent: HTMLElement,
    options: GsiButtonConfiguration
  ) => void;
  cancel?: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export interface GoogleSignInButtonProps {
  /** Internal path to navigate to after a successful Supabase sign-in. Defaults to `/`. */
  redirectTo?: string;
  /** Optional callback executed immediately before navigating after sign-in succeeds (e.g., to persist resume state). */
  onBeforeRedirect?: () => void;
  /** Optional callback executed after `signInWithIdToken` succeeds. */
  onSuccess?: () => void;
  /** Optional callback invoked if authentication fails. */
  onError?: (message: string) => void;
  /** Force a full browser navigation (`window.location.assign`) after sign-in so same-route mount effects & server components re-run cleanly. */
  forceHardReload?: boolean;
  /** Optional extra classes for the outer wrapper. */
  className?: string;
}

const GSI_SCRIPT_ID = 'google-gsi-client';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function generateNoncePair(): Promise<{
  rawNonce: string;
  hashedNonce: string;
}> {
  if (
    typeof window === 'undefined' ||
    !window.crypto?.getRandomValues ||
    !window.crypto?.subtle
  ) {
    throw new Error(
      'Web Crypto API is unavailable in this browser context. Please use HTTPS or localhost.'
    );
  }

  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  const rawNonce = bytesToBase64(randomBytes);

  const encoded = new TextEncoder().encode(rawNonce);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = bufferToHex(digest);

  return { rawNonce, hashedNonce };
}

export default function GoogleSignInButton({
  redirectTo = '/',
  onBeforeRedirect,
  onSuccess,
  onError,
  forceHardReload = false,
  className = '',
}: GoogleSignInButtonProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  const isConfigured = isSupabaseConfigured && Boolean(clientId);

  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const rawNonceRef = useRef<string | null>(null);
  const initSeqRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const callbacksRef = useRef({
    redirectTo,
    onBeforeRedirect,
    onSuccess,
    onError,
    forceHardReload,
  });

  useEffect(() => {
    callbacksRef.current = {
      redirectTo,
      onBeforeRedirect,
      onSuccess,
      onError,
      forceHardReload,
    };
  }, [redirectTo, onBeforeRedirect, onSuccess, onError, forceHardReload]);

  const [gsiReady, setGsiReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initializeAndRenderButton = useCallback(async () => {
    if (!isConfigured) return;
    if (typeof window === 'undefined') return;

    const googleId = window.google?.accounts?.id;
    const container = buttonContainerRef.current;
    if (!googleId || !container) return;

    const seq = ++initSeqRef.current;

    try {
      const { rawNonce, hashedNonce } = await generateNoncePair();
      if (!mountedRef.current || seq !== initSeqRef.current) return;

      rawNonceRef.current = rawNonce;

      const handleCredentialResponse = async (
        response: GoogleCredentialResponse
      ) => {
        if (!mountedRef.current) return;

        if (!response?.credential) {
          const msg = isHi
            ? 'Google से क्रेडेंशियल प्राप्त नहीं हुआ। कृपया पुनः प्रयास करें।'
            : 'Google did not return a sign-in credential. Please try again.';
          setErrorMsg(msg);
          callbacksRef.current.onError?.(msg);
          return;
        }

        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          const msg = isHi
            ? 'ऑथेंटिकेशन क्लाइंट उपलब्ध नहीं है। कृपया थोड़ी देर बाद प्रयास करें।'
            : 'Supabase client is not configured in this environment.';
          setErrorMsg(msg);
          callbacksRef.current.onError?.(msg);
          return;
        }

        const activeNonce = rawNonceRef.current;
        if (!activeNonce) {
          const msg = isHi
            ? 'साइन-इन सत्र रीसेट हो गया। कृपया पुनः क्लिक करें।'
            : 'Sign-in verification token expired. Please try again.';
          setErrorMsg(msg);
          callbacksRef.current.onError?.(msg);
          void initializeAndRenderButton();
          return;
        }

        setErrorMsg(null);
        setSigningIn(true);

        try {
          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: activeNonce,
          });

          if (error) {
            if (!mountedRef.current) return;
            setErrorMsg(error.message);
            callbacksRef.current.onError?.(error.message);
            setSigningIn(false);
            // Generate a fresh nonce before the next click attempt
            void initializeAndRenderButton();
            return;
          }

          callbacksRef.current.onBeforeRedirect?.();
          callbacksRef.current.onSuccess?.();

          const safeTarget = sanitizeReturnTo(
            callbacksRef.current.redirectTo,
            '/'
          );
          const targetPath = new URL(safeTarget, window.location.origin)
            .pathname;
          const shouldHardReload =
            callbacksRef.current.forceHardReload ||
            targetPath === window.location.pathname;

          if (shouldHardReload) {
            window.location.assign(safeTarget);
          } else {
            router.push(safeTarget);
            router.refresh();
          }
        } catch (err) {
          if (!mountedRef.current) return;
          const fallbackMsg = isHi
            ? 'Google साइन-इन पूरा नहीं हो सका। कृपया पुनः प्रयास करें।'
            : 'Google sign-in failed. Please try again.';
          const msg = err instanceof Error ? err.message : fallbackMsg;
          setErrorMsg(msg);
          callbacksRef.current.onError?.(msg);
          setSigningIn(false);
          void initializeAndRenderButton();
        }
      };

      googleId.initialize({
        client_id: clientId,
        callback: (response: GoogleCredentialResponse) => {
          void handleCredentialResponse(response);
        },
        nonce: hashedNonce,
        ux_mode: 'popup',
        use_fedcm_for_prompt: true,
      });

      // Match container width within Google GIS supported bounds (200px - 400px)
      const measuredWidth = container.clientWidth;
      const buttonWidth =
        measuredWidth > 0
          ? Math.min(Math.max(Math.floor(measuredWidth), 220), 400)
          : 320;

      container.innerHTML = '';
      googleId.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: buttonWidth,
      });

      setGsiReady(true);
    } catch (err) {
      if (!mountedRef.current || seq !== initSeqRef.current) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to initialize Google Sign-In.';
      setErrorMsg(msg);
      callbacksRef.current.onError?.(msg);
    }
  }, [clientId, isConfigured, isHi, router]);

  useEffect(() => {
    mountedRef.current = true;

    if (!isConfigured) {
      return () => {
        mountedRef.current = false;
      };
    }

    // Handle client-side re-navigation when GIS is already loaded on `window`
    if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      void initializeAndRenderButton();
    } else if (typeof document !== 'undefined') {
      // If the script tag is already present and still loading, hook into its load event
      const existingScript = document.getElementById(GSI_SCRIPT_ID);
      if (existingScript) {
        const handleExistingLoad = () => {
          void initializeAndRenderButton();
        };
        existingScript.addEventListener('load', handleExistingLoad);
        return () => {
          mountedRef.current = false;
          existingScript.removeEventListener('load', handleExistingLoad);
        };
      }
    }

    return () => {
      mountedRef.current = false;
    };
  }, [initializeAndRenderButton, isConfigured]);

  const handleScriptReady = useCallback(() => {
    void initializeAndRenderButton();
  }, [initializeAndRenderButton]);

  const handleScriptError = useCallback(() => {
    const msg = isHi
      ? 'Google साइन-इन स्क्रिप्ट लोड नहीं हो सकी। कृपया अपना नेटवर्क जांचें।'
      : 'Could not load Google Sign-In. Please check your connection and refresh.';
    setErrorMsg(msg);
    callbacksRef.current.onError?.(msg);
  }, [isHi]);

  if (!isSupabaseConfigured) {
    return (
      <div
        className={`rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-3 text-center text-xs text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] ${bodyLangFont} ${className}`}
      >
        {isHi
          ? 'Google साइन-इन अभी इस वातावरण में कॉन्फ़िगर नहीं है।'
          : 'Google Sign-In is unavailable until Supabase is configured.'}
      </div>
    );
  }

  if (!clientId) {
    return (
      <div
        role="alert"
        className={`flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6] ${bodyLangFont} ${className}`}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {isHi
            ? 'Google साइन-इन क्लाइंट आईडी कॉन्फ़िगर नहीं है।'
            : 'Google Sign-In is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).'}
        </span>
      </div>
    );
  }

  return (
    <div className={`w-full space-y-3 ${className}`}>
      <Script
        id={GSI_SCRIPT_ID}
        src={GSI_SCRIPT_SRC}
        strategy="afterInteractive"
        onReady={handleScriptReady}
        onError={handleScriptError}
      />

      {errorMsg && (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6] ${bodyLangFont}`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="relative flex min-h-[46px] w-full items-center justify-center">
        {/* Official Google Identity Services Button Container */}
        <div
          ref={buttonContainerRef}
          aria-busy={signingIn}
          className={`flex w-full items-center justify-center transition-opacity ${
            signingIn
              ? 'pointer-events-none opacity-0'
              : gsiReady
                ? 'opacity-100'
                : 'opacity-0'
          }`}
        />

        {/* Loading / Initializing Overlay */}
        {(signingIn || !gsiReady) && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2.5 text-xs font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#14532D] dark:text-[#34A876]" />
            <span className={bodyLangFont}>
              {signingIn
                ? isHi
                  ? 'SahiTick में साइन इन हो रहा है…'
                  : 'Signing in to SahiTick…'
                : isHi
                  ? 'Google साइन-इन तैयार हो रहा है…'
                  : 'Loading Google Sign-In…'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
