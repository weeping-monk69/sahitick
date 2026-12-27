import type { PaidPlanTier } from '@/lib/accessControl';

export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpaySuccessPayload) => void | Promise<void>;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: string,
    callback: (payload: { error?: { description?: string } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let razorpayScriptPromise: Promise<boolean> | null = null;

/**
 * Dynamically loads (or attaches to preloaded) Razorpay Checkout v1 browser script.
 * Guarantees failed script loads remove the broken DOM node and reset the promise
 * so retries never hang permanently.
 */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }
  if (typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<boolean>((resolve) => {
    if (typeof window.Razorpay === 'function') {
      resolve(true);
      return;
    }

    let settled = false;
    const finish = (ok: boolean, elToRemove?: HTMLScriptElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (!ok) {
        if (elToRemove && elToRemove.parentNode) {
          elToRemove.parentNode.removeChild(elToRemove);
        }
        razorpayScriptPromise = null;
      }
      resolve(ok);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );

    const timeoutId = window.setTimeout(() => {
      if (typeof window.Razorpay === 'function') {
        finish(true);
      } else {
        const stale = document.querySelector<HTMLScriptElement>(
          `script[src="${RAZORPAY_SCRIPT_SRC}"]`
        );
        finish(false, stale);
      }
    }, 12000);

    if (existing) {
      if (typeof window.Razorpay === 'function') {
        finish(true);
        return;
      }
      existing.addEventListener(
        'load',
        () => {
          finish(typeof window.Razorpay === 'function', existing);
        },
        { once: true }
      );
      existing.addEventListener(
        'error',
        () => {
          finish(false, existing);
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      finish(typeof window.Razorpay === 'function', script);
    };
    script.onerror = () => {
      finish(false, script);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export interface ValidatedCouponResponse {
  valid: boolean;
  source?: 'supabase' | 'local_demo';
  code?: string;
  discountPercent?: number;
  isFreeBypass?: boolean;
  eligiblePlans?: PaidPlanTier[];
  expiresAt?: string | null;
  remainingUses?: number;
  originalAmountPaise?: number;
  discountPaise?: number;
  discountedPricePaise?: number;
  finalAmountPaise?: number;
  pricesByPlan?: Record<
    PaidPlanTier,
    {
      originalPaise: number;
      discountPaise: number;
      finalPaise: number;
      isFreeBypass?: boolean;
    }
  >;
  error?: string;
}

export interface FreeBypassRedeemResponse {
  activated: boolean;
  freeBypass?: boolean;
  planTier?: PaidPlanTier;
  orderId?: string;
  paymentId?: string;
  couponCode?: string;
  code?: string;
  error?: string;
}

export async function redeemFreeCouponPass(
  planTier: PaidPlanTier,
  couponCode: string
): Promise<{ status: number; data: FreeBypassRedeemResponse }> {
  const res = await fetch('/api/payments/redeem-free', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planTier, couponCode }),
  });
  const data = (await res.json()) as FreeBypassRedeemResponse;
  return { status: res.status, data };
}

export async function validateCouponCode(
  code: string,
  planTier: PaidPlanTier = 'COMPLETE_PRO'
): Promise<ValidatedCouponResponse> {
  const res = await fetch('/api/coupons/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, planTier }),
  });

  const data = (await res.json()) as ValidatedCouponResponse;
  return data;
}

export interface LaunchCheckoutParams {
  planTier: PaidPlanTier;
  couponCode?: string | null;
  onSuccess: (result: {
    planTier: PaidPlanTier;
    orderId: string;
    paymentId: string;
  }) => void | Promise<void>;
  onAuthRequired: () => void;
  onBillingNotConfigured: (message: string) => void;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

/**
 * Orchestrates the full server-verified Razorpay Checkout lifecycle:
 * 1. `POST /api/payments/create-order`
 * 2. Loads `checkout.razorpay.com/v1/checkout.js` & opens Razorpay modal
 * 3. `POST /api/payments/verify` (HMAC-SHA256 verification + service-role upgrade)
 */
export async function launchRazorpayCheckout(
  params: LaunchCheckoutParams
): Promise<void> {
  const {
    planTier,
    couponCode,
    onSuccess,
    onAuthRequired,
    onBillingNotConfigured,
    onError,
    onDismiss,
  } = params;

  try {
    const orderRes = await fetch('/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planTier,
        couponCode: couponCode || null,
      }),
    });

    const orderJson = (await orderRes.json()) as {
      freeBypassRequired?: boolean;
      couponCode?: string | null;
      orderId?: string;
      amount?: number;
      currency?: string;
      keyId?: string;
      userEmail?: string;
      userName?: string;
      code?: string;
      error?: string;
    };

    if (orderRes.status === 401 || orderJson.code === 'AUTH_REQUIRED') {
      onAuthRequired();
      return;
    }

    if (orderRes.status === 503 || orderJson.code === 'BILLING_NOT_CONFIGURED') {
      onBillingNotConfigured(
        orderJson.error ??
          'Razorpay/Supabase credentials are not configured in this local environment.'
      );
      return;
    }

    // Server-verified 100% Free Coupon Bypass (never opens Razorpay modal)
    if (
      orderRes.ok &&
      (orderJson.freeBypassRequired || orderJson.code === 'FREE_BYPASS_REQUIRED')
    ) {
      const codeToRedeem = orderJson.couponCode ?? couponCode ?? '';
      const freeRes = await redeemFreeCouponPass(planTier, codeToRedeem);
      if (freeRes.status === 401 || freeRes.data.code === 'AUTH_REQUIRED') {
        onAuthRequired();
        return;
      }
      if (
        freeRes.status === 503 ||
        freeRes.data.code === 'BILLING_NOT_CONFIGURED'
      ) {
        onBillingNotConfigured(
          freeRes.data.error ??
            'Supabase credentials are required for server-verified free activation.'
        );
        return;
      }
      if (!freeRes.data.activated) {
        onError(freeRes.data.error ?? 'Could not activate 100% free coupon pass.');
        return;
      }
      await onSuccess({
        planTier: freeRes.data.planTier ?? planTier,
        orderId: freeRes.data.orderId ?? `free_coupon_${codeToRedeem}`,
        paymentId: freeRes.data.paymentId ?? `free_bypass_${codeToRedeem}`,
      });
      return;
    }

    if (!orderRes.ok || !orderJson.orderId || !orderJson.keyId || !orderJson.amount) {
      onError(orderJson.error ?? 'Could not initialize Razorpay order.');
      return;
    }

    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded || typeof window.Razorpay !== 'function') {
      onError(
        'Failed to load Razorpay Checkout script. Please check your internet connection and retry.'
      );
      return;
    }

    const rzp = new window.Razorpay({
      key: orderJson.keyId,
      amount: orderJson.amount,
      currency: orderJson.currency ?? 'INR',
      name: 'SahiTick',
      description:
        planTier === 'COMPLETE_PRO'
          ? 'Complete Prelims Pass — GS-1 + CSAT + Full-Season CA Engine'
          : 'GS-1 Foundation Pass — UPSC Prelims 2027',
      order_id: orderJson.orderId,
      prefill: {
        name: orderJson.userName || undefined,
        email: orderJson.userEmail || undefined,
      },
      theme: {
        color: '#059669',
      },
      modal: {
        ondismiss: () => {
          onDismiss?.();
        },
      },
      handler: async (paymentResponse: RazorpaySuccessPayload) => {
        try {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paymentResponse),
          });
          const verifyJson = (await verifyRes.json()) as {
            verified?: boolean;
            planTier?: PaidPlanTier;
            orderId?: string;
            paymentId?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyJson.verified) {
            onError(
              verifyJson.error ??
                'Payment verification failed. If money was deducted, our webhook will activate your pass automatically within moments.'
            );
            return;
          }

          await onSuccess({
            planTier: verifyJson.planTier ?? planTier,
            orderId: verifyJson.orderId ?? paymentResponse.razorpay_order_id,
            paymentId:
              verifyJson.paymentId ?? paymentResponse.razorpay_payment_id,
          });
        } catch {
          onError(
            'Network interruption while verifying payment. Your pass will activate automatically via Razorpay webhook.'
          );
        }
      },
    });

    rzp.on('payment.failed', (failure) => {
      onError(
        failure.error?.description ?? 'Payment was declined or cancelled.'
      );
    });

    rzp.open();
  } catch (err) {
    onError(
      err instanceof Error ? err.message : 'Unexpected checkout error.'
    );
  }
}
