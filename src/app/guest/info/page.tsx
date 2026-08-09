import type { Metadata } from "next";
import { GuestChapterLocked } from "@/components/guest/GuestChapterLocked";
import { GuestInfoExperience } from "@/components/guest/GuestInfoExperience";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import {
  getLiveHostel,
  getLiveHouseInfoCards,
} from "@/data/demo/staff-store";
import { getStayBundle, isStayUnlocked } from "@/data/stays";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Info",
};

function resolveCardParam(params: {
  card?: string | string[];
  cardId?: string | string[];
}): string | undefined {
  const raw = params.card ?? params.cardId;
  if (Array.isArray(raw)) return raw[0]?.trim() || undefined;
  return raw?.trim() || undefined;
}

export default async function GuestInfoPage({
  searchParams,
}: {
  searchParams: Promise<{ card?: string | string[]; cardId?: string | string[] }>;
}) {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = await getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;

  if (!isStayUnlocked(bundle.stay)) {
    return (
      <GuestPageShell hostelId={hostel.id} hostelName={hostel.name} showNav>
        <GuestChapterLocked chapter="Info" />
      </GuestPageShell>
    );
  }

  const params = await searchParams;
  const cards = getLiveHouseInfoCards(hostel.id);

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stayId}
      chapter="info"
    >
      <GuestInfoExperience
        stayId={stayId}
        hostelName={hostel.name}
        cards={cards}
        initialCardId={resolveCardParam(params)}
      />
    </GuestPageShell>
  );
}
