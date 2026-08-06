import type { Metadata } from "next";
import Link from "next/link";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  beds as allBeds,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  getStaffHostel,
  listHandoverNotes,
} from "@/data/demo/staff-store";
import { countOpenHouseOps } from "@/data/demo/house-ops-store";
import {
  countArrivalsNeedingBed,
} from "@/data/demo/reservation-store";
import { getActiveStaysForHostel } from "@/data/demo/seed";
import {
  getPendingStaysLive,
  stayBalanceDue,
} from "@/data/demo/stay-store";
import { isSameLocalDay } from "@/lib/guest";
import {
  hasHouseFloorModules,
  resolveHouseOpsModules,
} from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import {
  hasStaffCapability,
  staffHomePath,
} from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Reception desk",
};

export default async function StaffOverviewPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (session.role === "housekeeping") {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const modules = resolveHouseOpsModules(hostel);
  const showHouseNav = hasHouseFloorModules(modules);
  const canHandover =
    modules.shiftHandover && hasStaffCapability(session.role, "handover");
  const canAdmin = hasStaffCapability(session.role, "admin");
  const canCheckIn = hasStaffCapability(session.role, "checkIn");

  const activeStays = getActiveStaysForHostel(hostel.id);
  const pendingStays = getPendingStaysLive(hostel.id);
  const handoverNotes = modules.shiftHandover
    ? listHandoverNotes(hostel.id)
    : [];
  const now = new Date();

  const openHandover = handoverNotes.filter((n) => !n.resolved);
  const pinnedHandover = openHandover.filter((n) => n.pinned);
  const leavingToday = activeStays.filter((s) =>
    isSameLocalDay(s.checkOut, now),
  );
  const houseOps = countOpenHouseOps(hostel.id, modules);
  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const bedCount = allBeds.filter((b) => roomIds.has(b.roomId)).length;
  const occupied = activeStays.length;
  const occupancyPct =
    bedCount > 0 ? Math.round((occupied / bedCount) * 100) : 0;
  const balancesDue = activeStays.filter((s) => stayBalanceDue(s) > 0);
  const balancesDueTotal = balancesDue.reduce(
    (sum, s) => sum + stayBalanceDue(s),
    0,
  );

  const needsBed = await countArrivalsNeedingBed(hostel.id);
  const readyCheckIn = pendingStays.length;
  const houseWorkOpen =
    houseOps.openFaults +
    houseOps.dirtyOrCleaning +
    (modules.guestRequestApproval ? houseOps.pendingApprovals : 0) +
    houseOps.openIncidents;

  const needsYou: { href: string; label: string; detail: string }[] = [];
  if (canCheckIn && needsBed > 0) {
    needsYou.push({
      href: "/staff/arrivals",
      label: "Assign beds",
      detail: `${needsBed} booking${needsBed === 1 ? "" : "s"} without a bed`,
    });
  }
  if (canCheckIn && readyCheckIn > 0) {
    needsYou.push({
      href: "/staff/arrivals",
      label: "Pending check-ins",
      detail: `${readyCheckIn} guest${readyCheckIn === 1 ? "" : "s"} with PIN ready`,
    });
  }
  if (canCheckIn && leavingToday.length > 0) {
    needsYou.push({
      href: "/staff/guests",
      label: "Leaving today",
      detail: `${leavingToday.length} guest${leavingToday.length === 1 ? "" : "s"} — check out frees the bed`,
    });
  }
  if (showHouseNav && houseWorkOpen > 0) {
    needsYou.push({
      href: "/staff/house",
      label: "Open house work",
      detail: `${houseWorkOpen} item${houseWorkOpen === 1 ? "" : "s"} on House`,
    });
  }
  if (canHandover && pinnedHandover.length > 0) {
    needsYou.push({
      href: "/staff/house",
      label: "Pinned handover",
      detail: pinnedHandover[0]?.body.slice(0, 80) || "Open note for next shift",
    });
  } else if (canHandover && openHandover.length > 0) {
    needsYou.push({
      href: "/staff/house",
      label: "Handover notes",
      detail: `${openHandover.length} open for the next shift`,
    });
  }

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head staff-desk__home-head">
          <p className="staff-kicker">Staff desk</p>
          <StaffHeadingWithInfo
            as="h1"
            titleClassName="staff-page-title"
            title="Today at a glance"
            info="Calm overview only — counts and links to work that needs you. Arrivals, Guests, House, and Events hold the detail."
          />
          <nav
            className="staff-ops__btn-row staff-desk__jumps"
            aria-label="Quick links"
          >
            {canCheckIn ? (
              <Link href="/staff/arrivals" className="staff-ops__primary">
                Arrivals
              </Link>
            ) : null}
            {showHouseNav ? (
              <Link href="/staff/house" className="staff-ops__ghost">
                House
              </Link>
            ) : null}
            <Link href="/staff/guests" className="staff-ops__ghost">
              Guests
            </Link>
            {canAdmin ? (
              <Link href="/staff/admin" className="staff-ops__ghost">
                Admin
              </Link>
            ) : null}
          </nav>
        </header>

        <section className="staff-desk__metrics" aria-label="Today at a glance" data-tour="desk-metrics">
          <Link
            href="/staff/arrivals"
            className="staff-desk__metric staff-desk__metric--attention staff-desk__metric-link"
          >
            <p className="staff-kicker">Needs beds</p>
            <p className="staff-desk__metric-value">{needsBed}</p>
            <p className="type-caption">Unassigned bookings</p>
          </Link>
          <Link
            href="/staff/arrivals"
            className="staff-desk__metric staff-desk__metric-link"
          >
            <p className="staff-kicker">Check-ins</p>
            <p className="staff-desk__metric-value">{readyCheckIn}</p>
            <p className="type-caption">PIN ready · not yet in</p>
          </Link>
          <Link
            href="/staff/guests"
            className="staff-desk__metric staff-desk__metric-link"
          >
            <p className="staff-kicker">Leaving today</p>
            <p className="staff-desk__metric-value">{leavingToday.length}</p>
            <p className="type-caption">Check out frees beds</p>
          </Link>
          <Link
            href="/staff/guests"
            className="staff-desk__metric staff-desk__metric-link"
          >
            <p className="staff-kicker">Occupancy</p>
            <p className="staff-desk__metric-value">{occupancyPct}%</p>
            <p className="type-caption">
              {occupied} of {bedCount} beds tonight
            </p>
          </Link>
          <Link
            href="/staff/guests"
            className="staff-desk__metric staff-desk__metric-link"
          >
            <p className="staff-kicker">In the house</p>
            <p className="staff-desk__metric-value">{occupied}</p>
            <p className="type-caption">Checked-in guests</p>
          </Link>
          <Link
            href="/staff/guests"
            className={`staff-desk__metric staff-desk__metric-link${balancesDue.length > 0 ? " staff-desk__metric--attention" : ""}`}
          >
            <p className="staff-kicker">Balances due</p>
            <p className="staff-desk__metric-value">{balancesDue.length}</p>
            <p className="type-caption">
              {balancesDue.length > 0
                ? `€${balancesDueTotal.toFixed(0)} outstanding`
                : "All settled"}
            </p>
          </Link>
          {showHouseNav ? (
            <Link
              href="/staff/house"
              className="staff-desk__metric staff-desk__metric-link"
            >
              <p className="staff-kicker">House work</p>
              <p className="staff-desk__metric-value">{houseWorkOpen}</p>
              <p className="type-caption">Faults, turns, requests</p>
            </Link>
          ) : null}
          {canHandover ? (
            <Link
              href="/staff/house"
              className="staff-desk__metric staff-desk__metric-link"
            >
              <p className="staff-kicker">Handover</p>
              <p className="staff-desk__metric-value">{openHandover.length}</p>
              <p className="type-caption">
                {pinnedHandover.length > 0
                  ? `${pinnedHandover.length} pinned`
                  : "Open notes"}
              </p>
            </Link>
          ) : null}
        </section>

        <section className="staff-panel mt-6" aria-labelledby="needs-you">
          <div className="staff-panel__head">
            <h2 id="needs-you" className="staff-title">
              Needs you
            </h2>
          </div>
          {needsYou.length === 0 ? (
            <p className="staff-hint">Nothing urgent — desk is clear.</p>
          ) : (
            <ul className="staff-desk__list">
              {needsYou.map((item) => (
                <li key={item.label} className="staff-desk__row">
                  <div className="min-w-0">
                    <p className="type-body-sm font-semibold text-text-primary">
                      {item.label}
                    </p>
                    <p className="type-caption">{item.detail}</p>
                  </div>
                  <Link href={item.href} className="staff-ops__primary">
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </StaffPageShell>
  );
}
