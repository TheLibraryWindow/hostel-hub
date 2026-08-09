import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  constructStripeEvent,
  markStayPaidFromPayment,
} from "@/lib/payments";
import type Stripe from "stripe";

export const runtime = "nodejs";

function stayIdFromSession(session: Stripe.Checkout.Session): string | null {
  const fromMeta = session.metadata?.stayId?.trim();
  if (fromMeta) return fromMeta;
  const fromRef = session.client_reference_id?.trim();
  return fromRef || null;
}

/**
 * Stripe → HostelHub: mark stay folio paid after Checkout completes.
 * Configure endpoint: POST /api/stripe/webhook
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    const constructed = constructStripeEvent(payload, signature);
    if (!constructed) {
      return NextResponse.json(
        { error: "Stripe webhook not configured" },
        { status: 503 },
      );
    }
    event = constructed;
  } catch (err) {
    console.error("[stripe webhook] signature verify failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (
      session.payment_status === "paid" ||
      session.payment_status === "no_payment_required" ||
      session.status === "complete"
    ) {
      const stayId = stayIdFromSession(session);
      if (stayId) {
        await markStayPaidFromPayment(stayId);
        revalidatePath("/guest");
        revalidatePath("/staff/guests");
        revalidatePath("/staff");
      } else {
        console.warn(
          "[stripe webhook] checkout.session.completed missing stayId",
        );
      }
    }
  }

  return NextResponse.json({ received: true });
}
