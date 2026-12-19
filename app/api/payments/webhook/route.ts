import { NextResponse } from 'next/server';
import {
  fulfillVerifiedPayment,
  markPaymentFailedIfCreated,
  verifyHmacSha256Signature,
} from '@/lib/paymentFulfillment';

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        status?: string;
      };
    };
  };
}

/**
 * Razorpay Webhook Backup Reliability Layer
 * Verifies `x-razorpay-signature` against raw body using `RAZORPAY_WEBHOOK_SECRET`
 * and `crypto.timingSafeEqual`. Handles `payment.captured` so users who close
 * their browser mid-payment still receive their Pro pass automatically.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? '';
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' },
      { status: 503 }
    );
  }

  const receivedSignature = request.headers.get('x-razorpay-signature') ?? '';
  if (!receivedSignature) {
    return NextResponse.json(
      { error: 'Missing x-razorpay-signature header.' },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  const isValid = verifyHmacSha256Signature({
    payload: rawBody,
    receivedSignature,
    secret: webhookSecret,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: 'Invalid Razorpay webhook signature.' },
      { status: 400 }
    );
  }

  let eventBody: RazorpayWebhookEvent;
  try {
    eventBody = JSON.parse(rawBody) as RazorpayWebhookEvent;
  } catch {
    return NextResponse.json(
      { error: 'Invalid webhook JSON payload.' },
      { status: 400 }
    );
  }

  const eventName = eventBody.event ?? '';
  const paymentEntity = eventBody.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;

  if (eventName === 'payment.captured') {
    if (!orderId || !paymentId) {
      return NextResponse.json(
        { error: 'Webhook payment.captured payload missing order_id or id.' },
        { status: 400 }
      );
    }

    const result = await fulfillVerifiedPayment({
      orderId,
      paymentId,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error ?? 'Webhook payment fulfillment failed.' },
        { status: result.statusCode ?? 500 }
      );
    }

    return NextResponse.json({
      received: true,
      handled: true,
      event: eventName,
      alreadyPaid: Boolean(result.alreadyPaid),
      planTier: result.planTier,
    });
  }

  if (eventName === 'payment.failed' && orderId) {
    await markPaymentFailedIfCreated({
      orderId,
      paymentId: paymentId ?? null,
    });
    return NextResponse.json({
      received: true,
      handled: true,
      event: eventName,
    });
  }

  // Acknowledge non-target webhook events with 200 so Razorpay does not retry unnecessarily
  return NextResponse.json({
    received: true,
    handled: false,
    event: eventName,
  });
}
