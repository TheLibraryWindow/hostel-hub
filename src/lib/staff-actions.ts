"use server";

import {
  applyBlankHostelTemplate,
  publishAnnouncement,
  resetHostelToSeed,
  updateHostelProfile,
  updateHouseContent,
} from "@/data/demo/staff-store";
import { checkInStay, resetStayToUpcoming } from "@/data/demo/stay-store";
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

function revalidateGuestAndStaff() {
  revalidatePath("/staff");
  revalidatePath("/staff/setup");
  revalidatePath("/staff/invite");
  revalidatePath("/staff/guests");
  revalidatePath("/staff/house");
  revalidatePath("/guest");
  revalidatePath("/guest/out");
  revalidatePath("/guest/meet");
  revalidatePath("/guest/you");
  revalidatePath("/guest/access");
}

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
    checkInTime: String(formData.get("checkInTime") ?? "").trim(),
    checkoutTime: String(formData.get("checkoutTime") ?? "").trim(),
    breakfastInfo: String(formData.get("breakfastInfo") ?? "").trim(),
    kitchenHours: String(formData.get("kitchenHours") ?? "").trim(),
    quietHours: String(formData.get("quietHours") ?? "").trim(),
    laundryInfo: String(formData.get("laundryInfo") ?? "").trim(),
    luggageStorage: String(formData.get("luggageStorage") ?? "").trim(),
    entryNotes: String(formData.get("entryNotes") ?? "").trim(),
  });

  revalidateGuestAndStaff();
  return { success: "House content updated for the demo stay." };
}

export async function saveHostelProfile(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) {
    return { error: "Give the hostel a name guests will recognise." };
  }

  const door = String(formData.get("buildingDoorCode") ?? "").trim();
  const roomDoor = String(formData.get("roomDoorCode") ?? "").trim();

  updateHostelProfile(hostelId, {
    name,
    city: String(formData.get("city") ?? "").trim(),
    neighbourhood: String(formData.get("neighbourhood") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    wifiNetwork: String(formData.get("wifiNetwork") ?? "").trim(),
    wifiPassword: String(formData.get("wifiPassword") ?? "").trim(),
    receptionHours: String(formData.get("receptionHours") ?? "").trim(),
    checkInTime: String(formData.get("checkInTime") ?? "").trim(),
    checkoutTime: String(formData.get("checkoutTime") ?? "").trim(),
    buildingDoorCode: door || null,
    roomDoorCode: roomDoor || null,
    keyInstructions: String(formData.get("keyInstructions") ?? "").trim(),
    entryNotes: String(formData.get("entryNotes") ?? "").trim(),
    receptionPhone: String(formData.get("receptionPhone") ?? "").trim(),
    emergencyContact: String(formData.get("emergencyContact") ?? "").trim(),
  });

  revalidateGuestAndStaff();
  return { success: "Hostel profile saved. Guests will see these essentials." };
}

export async function startBlankHostelSetup(
  _prev: StaffFormState,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };
  applyBlankHostelTemplate(hostelId);
  revalidateGuestAndStaff();
  return {
    success:
      "Blank profile loaded — fill in your hostel details. Demo login codes stay the same.",
  };
}

export async function restoreGardenHostelSetup(
  _prev: StaffFormState,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };
  resetHostelToSeed(hostelId);
  revalidateGuestAndStaff();
  return { success: "Restored The Garden Hostel demo profile." };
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

  revalidateGuestAndStaff();
  return { success: "Announcement published to the guest house." };
}

export async function authoriseGuestCheckIn(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const stay = checkInStay(stayId);
  if (!stay || stay.hostelId !== hostelId) {
    return { error: "Could not check in that guest." };
  }

  revalidateGuestAndStaff();
  return {
    success: "Guest checked in — House, Out, and People are unlocked on their phone.",
  };
}

export async function resetPendingArrival(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const later = new Date();
  later.setHours(15, 0, 0, 0);
  if (later.getTime() < Date.now()) {
    later.setDate(later.getDate() + 1);
  }

  const stay = resetStayToUpcoming(stayId, later.toISOString());
  if (!stay || stay.hostelId !== hostelId) {
    return { error: "Could not reset that stay." };
  }

  revalidateGuestAndStaff();
  return { success: "Stay reset to pending — useful for replaying the desk story." };
}
