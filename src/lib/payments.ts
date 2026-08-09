/**
 * Guest stay balance payments — Stripe Checkout when configured,
 * otherwise a local demo pay page so `/demo` works offline.
 */

import Stripe from "stripe";
import {
  getStay,
  stayBalanceDue,
  updateStayFolio,
} from "@/data/stays";
import type { Stay } from "@/lib/types";

export function appBaseUrl(): string {
  const fromEnv =
    process.env.AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "";
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  return "http://localhost:3000";
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key, {
    apiVersion: "2025-08-27.basil",
  });
}

export type PaymentLaunch = {
  url: string;
  mode: "stripe" | "demo";
};

/** Mark stay folio fully paid (webhook + demo confirm + Checkout success). */
export async function markStayPaidFromPayment(stayId: string): Promise<boolean> {
  const stay = await getStay(stayId);
  if (!stay) return false;
  const total = stay.totalCharge ?? 0;
  const due = stayBalanceDue(stay);
  if (due <= 0 && stay.paymentStatus === "paid") return true;
  await updateStayFolio(stayId, {
    totalCharge: total > 0 ? total : stay.paidAmount ?? 0,
    markPaid: true,
    folioNote: stay.folioNote
      ? `${stay.folioNote} · Paid online`
      : "Paid online",
  });
  return true;
}

/**
 * Build a payment URL for the outstanding stay balance.
 * Stripe Checkout Session when keys exist; demo page otherwise.
 */
export async function createStayPaymentLaunch(
  stay: Stay,
  guestName?: string,
): Promise<PaymentLaunch | { error: string }> {
  const due = stayBalanceDue(stay);
  if (due <= 0) {
    return { error: "Nothing left to pay on this stay." };
  }

  const amountCents = Math.round(due * 100);
  if (amountCents < 50) {
    return { error: "Balance is too small to charge online (min €0.50)." };
  }

  const base = appBaseUrl();
  const stripe = getStripe();

  if (!stripe) {
    return {
      url: `${base}/guest/pay/${encodeURIComponent(stay.id)}`,
      mode: "demo",
    };
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${base}/guest/pay/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/guest?pay=cancelled`,
      client_reference_id: stay.id,
      metadata: {
        stayId: stay.id,
        hostelId: stay.hostelId,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: amountCents,
            product_data: {
              name: `Stay balance${guestName ? ` · ${guestName}` : ""}`,
              description: "Outstanding balance for your hostel stay",
            },
          },
        },
      ],
    });

    if (!session.url) {
      return { error: "Stripe did not return a checkout URL." };
    }

    return { url: session.url, mode: "stripe" };
  } catch (err) {
    console.error("[payments] Stripe checkout failed:", err);
    return {
      error: "Couldn’t start card payment. Try again or pay at reception.",
    };
  }
}

export function constructStripeEvent(
  payload: string | Buffer,
  signature: string,
): Stripe.Event | null {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) return null;
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

export async function retrieveCheckoutSession(
  sessionId: string,
): Promise<Stripe.Checkout.Session | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  try {
    return await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    console.error("[payments] retrieve session failed:", err);
    return null;
  }
}
