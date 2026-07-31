import type { Metadata } from "next";
import {
  AnnouncementForm,
  HouseInfoCardsManager,
} from "@/components/staff/StaffForms";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  getStaffHostel,
  listHouseInfoCards,
  listStaffAnnouncements,
} from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin · Guide",
};

export default async function StaffAdminGuidePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");
  const announcements = listStaffAnnouncements(hostel.id);
  const infoCards = listHouseInfoCards(hostel.id);

  return (
    <div className="staff-admin__stack">
      <section className="staff-panel" aria-labelledby="admin-cards">
        <StaffHeadingWithInfo
          id="admin-cards"
          title="Guest Info guide cards"
          info="Longer house content — kitchen, cinema, laundry, quiet hours — shown on the guest Info tab. Day-to-day notices are posted from the Staff desk."
        />
        <div className="mt-5">
          <HouseInfoCardsManager cards={infoCards} />
        </div>
      </section>

      <section className="staff-panel" aria-labelledby="admin-notices">
        <StaffHeadingWithInfo
          id="admin-notices"
          title="Publish a notice"
          info="Same capability as the Staff desk — reception can post from Desk without opening Admin. Optionally deep-link guests to a guide card."
        />
        <p className="staff-hint mt-2">
          Usual path:{" "}
          <Link href="/staff" className="underline underline-offset-2">
            Staff desk
          </Link>
          . Use this form when you are already configuring the guide.
        </p>
        <div className="mt-4">
          <AnnouncementForm
            infoCards={infoCards}
            defaultInfoCardId="info_kitchen"
          />
        </div>
        {announcements.length > 0 ? (
          <ul className="mt-6 space-y-3" aria-label="Recent notices">
            {announcements.slice(0, 5).map((a) => (
              <li key={a.id} className="staff-notice">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="type-body-sm font-medium">{a.title}</p>
                  <StatusChip
                    tone={a.priority === "high" ? "warning" : "neutral"}
                  >
                    {a.priority}
                  </StatusChip>
                </div>
                <p className="mt-1 type-caption text-text-secondary">
                  {a.message}
                </p>
                {a.actionHref ? (
                  <p className="mt-1 type-caption text-text-muted">
                    Link: {a.actionLabel ?? "Open"} → {a.actionHref}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
