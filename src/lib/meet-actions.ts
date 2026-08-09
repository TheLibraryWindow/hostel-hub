"use server";

import { createMeetPost } from "@/data/demo/meet-store";
import { getStayBundle } from "@/data/stays";
import { getGuestStayId } from "@/lib/guest-actions";
import type { MeetPostKind } from "@/lib/types";
import { revalidatePath } from "next/cache";

export type MeetComposeState = {
  error?: string;
  success?: boolean;
};

const KINDS: MeetPostKind[] = ["looking-for", "hangout", "offer", "tip"];

export async function composeMeetPost(
  _prev: MeetComposeState,
  formData: FormData,
): Promise<MeetComposeState> {
  const stayId = await getGuestStayId();
  if (!stayId) {
    return { error: "Your stay session expired. Sign in again to post." };
  }

  const bundle = await getStayBundle(stayId);
  if (!bundle) {
    return { error: "We couldn’t find your active stay." };
  }

  const body = String(formData.get("body") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "hangout");
  const kind = (KINDS.includes(kindRaw as MeetPostKind) ? kindRaw : "hangout") as MeetPostKind;

  if (body.length < 8) {
    return { error: "Write a little more so others know what you mean." };
  }
  if (body.length > 280) {
    return { error: "Keep it under 280 characters." };
  }

  createMeetPost({
    hostelId: bundle.hostel.id,
    stayId: bundle.stay.id,
    authorTravellerId: bundle.traveller.id,
    kind,
    body,
  });

  revalidatePath("/guest/meet");
  revalidatePath("/guest/you");
  return { success: true };
}
