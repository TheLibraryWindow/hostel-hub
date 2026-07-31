import type { Metadata } from "next";
import Link from "next/link";
import {
  StaffBedTurnPanel,
  StaffFaultPanel,
  StaffGuestRequestPanel,
  StaffLostFoundPanel,
} from "@/components/staff/StaffHouseOpsPanels";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  beds as allBeds,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  countOpenHouseOps,
  listBedTurns,
  listFaultTickets,
  listGuestRequests,
  listLostFoundItems,
} from "@/data/demo/house-ops-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House ops",
};

export default async function StaffHousePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const tickets = listFaultTickets(hostel.id);
  const turns = listBedTurns(hostel.id);
  const lostFound = listLostFoundItems(hostel.id);
  const requests = listGuestRequests(hostel.id);
  const counts = countOpenHouseOps(hostel.id);

  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const beds = allBeds
    .filter((b) => roomIds.has(b.roomId))
    .map((bed) => {
      const room = hostelRooms.find((r) => r.id === bed.roomId)!;
      return {
        bedId: bed.id,
        bedLabel: bed.label,
        roomId: room.id,
        roomName: room.name,
      };
    });

  const openFaults = tickets.filter((t) => t.status !== "done").length;
  const activeTurns = turns.filter((t) => t.status !== "ready").length;
  const foundItems = lostFound.filter((i) => i.status === "found").length;
  const openRequests = requests.filter(
    (r) => r.status === "open" || r.status === "approved",
  ).length;

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head staff-desk__home-head">
          <p className="staff-kicker">Staff desk · House</p>
          <StaffHeadingWithInfo
            as="h1"
            titleClassName="staff-page-title"
            title="House ops"
            info="Day-to-day house work: fault tickets, bed turns from departures, lost & found, and guest requests. Demo data stays in memory — not Admin config."
          />
          <nav className="staff-ops__btn-row staff-desk__jumps" aria-label="Quick links">
            <Link href="/staff" className="staff-ops__ghost">
              Back to desk
            </Link>
            <Link href="/staff/guests" className="staff-ops__ghost">
              Roster
            </Link>
          </nav>
        </header>

        <section className="staff-desk__metrics" aria-label="House at a glance">
          <div className="staff-desk__metric staff-desk__metric--attention">
            <p className="staff-kicker">Faults</p>
            <p className="staff-desk__metric-value">{openFaults}</p>
            <p className="type-caption">Open or in progress</p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">Turns</p>
            <p className="staff-desk__metric-value">{activeTurns}</p>
            <p className="type-caption">Dirty or cleaning</p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">Lost &amp; found</p>
            <p className="staff-desk__metric-value">{foundItems}</p>
            <p className="type-caption">Waiting to be claimed</p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">Requests</p>
            <p className="staff-desk__metric-value">{openRequests}</p>
            <p className="type-caption">Open or approved</p>
          </div>
        </section>

        <section className="staff-desk__zone" aria-labelledby="house-ops-zone">
          <div className="staff-desk__zone-head">
            <StaffHeadingWithInfo
              id="house-ops-zone"
              as="h2"
              titleClassName="staff-desk__zone-title"
              title="On the floor"
              info={`${counts.openFaults} faults · ${counts.dirtyOrCleaning} turns · ${counts.foundItems} found · ${counts.openRequests} requests — sticky-note killers for the desk.`}
            />
          </div>

          <div className="staff-desk staff-desk--house">
            <section
              className="staff-panel staff-desk__house-faults"
              aria-labelledby="house-faults"
            >
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="house-faults"
                  title="Fault / repair"
                  info="Report issues, set severity, move open → in progress → done. Guests can also file from House."
                  after={
                    openFaults > 0 ? (
                      <StatusChip tone="warning">{openFaults} open</StatusChip>
                    ) : (
                      <StatusChip tone="success">Clear</StatusChip>
                    )
                  }
                />
              </div>
              <StaffFaultPanel tickets={tickets} />
            </section>

            <section
              className="staff-panel staff-desk__house-turns"
              aria-labelledby="house-turns"
            >
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="house-turns"
                  title="Bed turns"
                  info="Dirty → cleaning → ready. Departures leaving today spawn clean work from the roster."
                  after={
                    activeTurns > 0 ? (
                      <StatusChip tone="warning">{activeTurns} active</StatusChip>
                    ) : (
                      <StatusChip tone="success">Clear</StatusChip>
                    )
                  }
                />
              </div>
              <StaffBedTurnPanel turns={turns} beds={beds} />
            </section>

            <section className="staff-panel" aria-labelledby="house-lost">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="house-lost"
                  title="Lost & found"
                  info="Log items when they turn up; mark claimed or disposed. Beats sticky notes on the counter."
                  after={
                    foundItems > 0 ? (
                      <StatusChip tone="warning">{foundItems} found</StatusChip>
                    ) : (
                      <StatusChip tone="success">Clear</StatusChip>
                    )
                  }
                />
              </div>
              <StaffLostFoundPanel items={lostFound} />
            </section>

            <section className="staff-panel" aria-labelledby="house-requests">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="house-requests"
                  title="Guest requests"
                  info="Late checkout, room moves, towels — open → approve / decline → done."
                  after={
                    openRequests > 0 ? (
                      <StatusChip tone="warning">
                        {openRequests} open
                      </StatusChip>
                    ) : (
                      <StatusChip tone="success">Clear</StatusChip>
                    )
                  }
                />
              </div>
              <StaffGuestRequestPanel requests={requests} />
            </section>
          </div>
        </section>
      </main>
    </StaffPageShell>
  );
}
