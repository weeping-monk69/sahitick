import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  fulfillVerifiedPayment,
  markPaymentFailedIfCreated,
  verifyHmacSha256Signature,
} from '@/lib/paymentFulfillment';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
} from '@/lib/supabaseServer';
import type { Payment } from '@/types/diagnostic';

const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = VerifyPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          verified: false,
          error:
            parsed.error.issues[0]?.message ??
            'Missing Razorpay verification fields.',
        },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? '';
    if (!razorpayKeySecret) {
      return NextResponse.json(
        {
          verified: false,
          error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
        },
        { status: 503 }
      );
    }

    // 1. Require authenticated Supabase user session
    const { user } = await getServerAuthContext();
    if (!user) {
      return NextResponse.json(
        {
          verified: false,
          error: 'Authentication required to verify payment.',
        },
        { status: 401 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          verified: false,
          error: 'Supabase service-role client is not configured on the server.',
        },
        { status: 503 }
      );
    }

    // 1b. Verify order ownership BEFORE mutating status on invalid signature
    const { data: existingRow, error: lookupError } = await admin
      .from('payments')
      .select('id, user_id, status')
      .eq('razorpay_order_id', razorpay_order_id)
      .maybeSingle();

    if (lookupError || !existingRow) {
      return NextResponse.json(
        {
          verified: false,
          error: 'Payment order record not found.',
        },
        { status: 404 }
      );
    }

    const payment = existingRow as Pick<Payment, 'id' | 'user_id' | 'status'>;
    if (payment.user_id !== user.id) {
      return NextResponse.json(
        {
          verified: false,
          error: 'Payment order does not belong to the authenticated user.',
        },
        { status: 403 }
      );
    }

    // 2. Cryptographic HMAC-SHA256 verification using crypto.timingSafeEqual
    const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
    const isSignatureValid = verifyHmacSha256Signature({
      payload,
      receivedSignature: razorpay_signature,
      secret: razorpayKeySecret,
    });

    if (!isSignatureValid) {
      await markPaymentFailedIfCreated({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        expectedUserId: user.id,
      });

      return NextResponse.json(
        {
          verified: false,
          error: 'Invalid Razorpay HMAC-SHA256 payment signature.',
        },
        { status: 400 }
      );
    }

    // 3. Only on valid signature: service-role fulfillment (payments -> PAID,
    //    coupons.used_count + 1, profiles.is_pro = true & plan_tier updated)
    const fulfillment = await fulfillVerifiedPayment({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      expectedUserId: user.id,
    });

    if (!fulfillment.ok) {
      return NextResponse.json(
        {
          verified: false,
          error: fulfillment.error ?? 'Payment fulfillment failed.',
        },
        { status: fulfillment.statusCode ?? 500 }
      );
    }

    return NextResponse.json({
      verified: true,
      alreadyPaid: Boolean(fulfillment.alreadyPaid),
      orderId: fulfillment.orderId,
      paymentId: fulfillment.paymentId,
      planTier: fulfillment.planTier,
      isPro: true,
    });
  } catch {
    return NextResponse.json(
      { verified: false, error: 'Malformed verification request body.' },
      { status: 400 }
    );
  }
}
