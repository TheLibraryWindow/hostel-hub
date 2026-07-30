"use server";

import {
  publishAnnouncement,
  updateHouseContent,
} from "@/data/demo/staff-store";
import { verifyStaffAccess } from "@/data/demo/seed";
import { STAFF_SESSION_COOKIE } from "@/lib/guest";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type StaffAccessState = {
  error?: string;
};

export async function authenticateStaff(
  _prev: StaffAccessState,
  formData: FormData,
): Promise<StaffAccessState> {
  const hostelCode = String(formData.get("hostelCode") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();

  if (!hostelCode || !pin) {
    return { error: "Enter the hostel code and staff PIN." };
  }

  const hostel = verifyStaffAccess(hostelCode, pin);
  if (!hostel) {
    return {
      error:
        "Those staff credentials don’t match. Use the demo hostel code and staff PIN from the README.",
    };
  }

  const jar = await cookies();
  jar.set(STAFF_SESSION_COOKIE, hostel.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect("/staff");
}

export async function clearStaffSession() {
  const jar = await cookies();
  jar.delete(STAFF_SESSION_COOKIE);
  redirect("/staff/access");
}

export async function getStaffHostelId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(STAFF_SESSION_COOKIE)?.value ?? null;
}

export type StaffFormState = {
  error?: string;
  success?: string;
};

export async function saveHouseContent(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  updateHouseContent(hostelId, {
    wifiNetwork: String(formData.get("wifiNetwork") ?? "").trim(),
    wifiPassword: String(formData.get("wifiPassword") ?? "").trim(),
    receptionHours: String(formData.get("receptionHours") ?? "").trim(),
    checkoutTime: String(formData.get("checkoutTime") ?? "").trim(),
    breakfastInfo: String(formData.get("breakfastInfo") ?? "").trim(),
    kitchenHours: String(formData.get("kitchenHours") ?? "").trim(),
    quietHours: String(formData.get("quietHours") ?? "").trim(),
    laundryInfo: String(formData.get("laundryInfo") ?? "").trim(),
    luggageStorage: String(formData.get("luggageStorage") ?? "").trim(),
    entryNotes: String(formData.get("entryNotes") ?? "").trim(),
  });

  revalidatePath("/staff");
  revalidatePath("/guest");
  return { success: "House content updated for the demo stay." };
}

export async function createStaffAnnouncement(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (title.length < 3 || message.length < 8) {
    return { error: "Add a clear title and message for guests." };
  }

  publishAnnouncement({
    hostelId,
    title,
    message,
    actionLabel: "House info",
    actionHref: "/guest",
  });

  revalidatePath("/staff");
  revalidatePath("/guest");
  return { success: "Announcement published to the guest house." };
}
