"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTravellerById } from "@/data/demo/seed";
import { getLiveStay, stayBalanceDue } from "@/data/demo/stay-store";
import { getGuestStayId } from "@/lib/guest-actions";
import {
  createStayPaymentLaunch,
  markStayPaidFromPayment,
  retrieveCheckoutSession,
} from "@/lib/payments";

export type GuestPayState = {
  error?: string;
  url?: string;
  mode?: "stripe" | "demo";
};

function revalidatePayPaths(stayId: string) {
  revalidatePath("/guest");
  revalidatePath(`/guest/pay/${stayId}`);
  revalidatePath("/staff/guests");
  revalidatePath("/staff");
}

/**
 * Guest taps Pay now — Stripe Checkout URL or demo pay page.
 */
export async function startGuestStayPayment(
  _prev: GuestPayState,
  formData: FormData,
): Promise<GuestPayState> {
  const sessionStayId = await getGuestStayId();
  const formStayId = String(formData.get("stayId") ?? "").trim();
  if (!sessionStayId) {
    return { error: "Your stay session expired. Unlock again." };
  }
  if (formStayId && formStayId !== sessionStayId) {
    return { error: "That payment isn’t for your current stay." };
  }

  const stay = getLiveStay(sessionStayId);
  if (!stay) return { error: "Stay not found." };
  if (stay.status !== "checked-in") {
    return { error: "Only checked-in stays can pay online." };
  }

  const traveller = getTravellerById(stay.travellerId);
  const launch = await createStayPaymentLaunch(stay, traveller?.firstName);
  if ("error" in launch) return { error: launch.error };

  redirect(launch.url);
}

/** Demo pay page — simulate a successful card payment without Stripe. */
export async function confirmDemoStayPayment(
  _prev: GuestPayState,
  formData: FormData,
): Promise<GuestPayState> {
  const sessionStayId = await getGuestStayId();
  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!sessionStayId || sessionStayId !== stayId) {
    return { error: "Your stay session expired. Unlock again." };
  }

  const stay = getLiveStay(stayId);
  if (!stay) return { error: "Stay not found." };
  if (stayBalanceDue(stay) <= 0) {
    redirect("/guest?pay=already");
  }

  const ok = markStayPaidFromPayment(stayId);
  if (!ok) return { error: "Couldn’t update your balance." };

  revalidatePayPaths(stayId);
  redirect("/guest?pay=success");
}

/** After Stripe Checkout success_url — confirm session and mark paid. */
export async function finalizeStripeCheckout(
  sessionId: string,
): Promise<{ error?: string; stayId?: string }> {
  const sessionStayId = await getGuestStayId();
  const session = await retrieveCheckoutSession(sessionId);
  if (!session) {
    return { error: "Couldn’t verify that payment with Stripe." };
  }
  if (session.payment_status !== "paid" && session.status !== "complete") {
    return { error: "Payment isn’t complete yet." };
  }

  const stayId =
    session.metadata?.stayId?.trim() ||
    session.client_reference_id?.trim() ||
    "";
  if (!stayId) {
    return { error: "Payment is missing stay details." };
  }
  if (sessionStayId && sessionStayId !== stayId) {
    return { error: "This payment doesn’t match your unlocked stay." };
  }

  markStayPaidFromPayment(stayId);
  revalidatePayPaths(stayId);
  return { stayId };
}
