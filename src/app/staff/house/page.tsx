import type { Metadata } from "next";
import Link from "next/link";
import {
  StaffBedTurnPanel,
  StaffDailyClosePanel,
  StaffFaultPanel,
  StaffGuestRequestPanel,
  StaffIncidentPanel,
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
  buildDailyCloseDraft,
  countOpenHouseOps,
  listBedTurns,
  listDailyCloseSnapshots,
  listFaultTickets,
  listGuestRequests,
  listIncidentReports,
  listLostFoundItems,
} from "@/data/demo/house-ops-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import {
  hasHouseFloorModules,
  resolveHouseOpsModules,
} from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House ops",
};

export default async function StaffHousePage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const modules = resolveHouseOpsModules(hostel);
  const showFaults =
    modules.faultTickets && hasStaffCapability(session.role, "faultTickets");
  const showTurns =
    modules.bedTurns && hasStaffCapability(session.role, "bedTurns");
  const showLostFound =
    modules.lostFound && hasStaffCapability(session.role, "lostFound");
  const showRequests =
    modules.guestRequests && hasStaffCapability(session.role, "guestRequests");
  const showIncidents =
    modules.incidentReports &&
    hasStaffCapability(session.role, "incidentReports");
  const showDailyClose =
    modules.dailyClose && hasStaffCapability(session.role, "dailyClose");
  const showHouseNav =
    hasHouseFloorModules(modules) &&
    (showFaults ||
      showTurns ||
      showLostFound ||
      showRequests ||
      showIncidents ||
      showDailyClose);
  const canAdmin = hasStaffCapability(session.role, "admin");

  const tickets = showFaults ? listFaultTickets(hostel.id) : [];
  const turns = showTurns ? listBedTurns(hostel.id) : [];
  const lostFound = showLostFound ? listLostFoundItems(hostel.id) : [];
  const requests = showRequests ? listGuestRequests(hostel.id) : [];
  const incidents = showIncidents ? listIncidentReports(hostel.id) : [];
  const closeDraft = showDailyClose ? buildDailyCloseDraft(hostel.id) : null;
  const closeSnapshots = showDailyClose
    ? listDailyCloseSnapshots(hostel.id)
    : [];
  const counts = countOpenHouseOps(hostel.id, modules);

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
  const pendingApprovals = modules.guestRequestApproval
    ? requests.filter((r) => r.status === "open").length
    : 0;
  const openIncidents = incidents.filter((i) => i.status !== "closed").length;
  const todayClosed = Boolean(
    closeDraft &&
      closeSnapshots.some((s) => s.dateKey === closeDraft.dateKey),
  );

  const metricBits: string[] = [];
  if (showFaults) metricBits.push(`${counts.openFaults} faults`);
  if (showTurns) metricBits.push(`${counts.dirtyOrCleaning} turns`);
  if (showLostFound) metricBits.push(`${counts.foundItems} found`);
  if (showRequests) {
    metricBits.push(
      modules.guestRequestApproval
        ? `${counts.pendingApprovals} pending`
        : `${counts.openRequests} requests`,
    );
  }
  if (showIncidents) {
    metricBits.push(`${counts.openIncidents} incidents`);
  }

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head staff-desk__home-head">
          <p className="staff-kicker">Staff desk · House</p>
          <StaffHeadingWithInfo
            as="h1"
            titleClassName="staff-page-title"
            title="House ops"
            info="Day-to-day house work for the modules this hostel has enabled — filtered to what your staff role can run."
          />
          <nav className="staff-ops__btn-row staff-desk__jumps" aria-label="Quick links">
            {hasStaffCapability(session.role, "roster") ? (
              <Link href="/staff" className="staff-ops__ghost">
                Back to desk
              </Link>
            ) : null}
            {canAdmin ? (
              <Link href="/staff/admin/modules" className="staff-ops__ghost">
                Modules
              </Link>
            ) : null}
            {hasStaffCapability(session.role, "roster") ? (
              <Link href="/staff/guests" className="staff-ops__ghost">
                Roster
              </Link>
            ) : null}
          </nav>
        </header>

        {!showHouseNav ? (
          <section className="staff-panel" aria-labelledby="house-empty">
            <StaffHeadingWithInfo
              id="house-empty"
              title="No House modules on"
              info="This hostel has turned off fault tickets, bed turns, lost & found, guest requests, incidents, and daily close — or your role can’t open them."
            />
            <p className="mt-3 type-body-sm text-text-secondary">
              Enable the queues you use under Admin — staff only see what this
              house needs.
            </p>
            {canAdmin ? (
              <div className="staff-panel__footer">
                <Link href="/staff/admin/modules" className="staff-ops__primary">
                  Open House ops modules
                </Link>
              </div>
            ) : null}
          </section>
        ) : (
          <>
            <section className="staff-desk__metrics" aria-label="House at a glance">
              {showFaults ? (
                <div className="staff-desk__metric staff-desk__metric--attention">
                  <p className="staff-kicker">Faults</p>
                  <p className="staff-desk__metric-value">{openFaults}</p>
                  <p className="type-caption">Open or in progress</p>
                </div>
              ) : null}
              {showTurns ? (
                <div className="staff-desk__metric">
                  <p className="staff-kicker">Turns</p>
                  <p className="staff-desk__metric-value">{activeTurns}</p>
                  <p className="type-caption">Dirty or cleaning</p>
                </div>
              ) : null}
              {showLostFound ? (
                <div className="staff-desk__metric">
                  <p className="staff-kicker">Lost &amp; found</p>
                  <p className="staff-desk__metric-value">{foundItems}</p>
                  <p className="type-caption">Waiting to be claimed</p>
                </div>
              ) : null}
              {showRequests ? (
                <div className="staff-desk__metric">
                  <p className="staff-kicker">
                    {modules.guestRequestApproval ? "Pending" : "Requests"}
                  </p>
                  <p className="staff-desk__metric-value">
                    {modules.guestRequestApproval
                      ? pendingApprovals
                      : openRequests}
                  </p>
                  <p className="type-caption">
                    {modules.guestRequestApproval
                      ? "Awaiting Approve / Decline"
                      : "Open or approved"}
                  </p>
                </div>
              ) : null}
              {showIncidents ? (
                <div className="staff-desk__metric">
                  <p className="staff-kicker">Incidents</p>
                  <p className="staff-desk__metric-value">{openIncidents}</p>
                  <p className="type-caption">Open or reviewed</p>
                </div>
              ) : null}
              {showDailyClose ? (
                <div className="staff-desk__metric">
                  <p className="staff-kicker">Day close</p>
                  <p className="staff-desk__metric-value">
                    {todayClosed ? "Done" : "—"}
                  </p>
                  <p className="type-caption">
                    {todayClosed
                      ? `Saved for ${closeDraft?.dateKey}`
                      : "Not closed yet today"}
                  </p>
                </div>
              ) : null}
            </section>

            <section className="staff-desk__zone" aria-labelledby="house-ops-zone">
              <div className="staff-desk__zone-head">
                <StaffHeadingWithInfo
                  id="house-ops-zone"
                  as="h2"
                  titleClassName="staff-desk__zone-title"
                  title="On the floor"
                  info={
                    metricBits.length > 0
                      ? `${metricBits.join(" · ")} — sticky-note killers for the desk.`
                      : "Enable modules under Admin to fill this floor."
                  }
                />
              </div>

              <div className="staff-desk staff-desk--house">
                {showFaults ? (
                  <section
                    className="staff-panel staff-desk__house-faults"
                    aria-labelledby="house-faults"
                  >
                    <div className="staff-panel__head">
                      <StaffHeadingWithInfo
                        id="house-faults"
                        title="Fault / repair"
                        info="Report issues, set severity, move open → in progress → done. Guests can also file from House when guest reporting is on."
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
                ) : null}

                {showTurns ? (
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
                ) : null}

                {showLostFound ? (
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
                ) : null}

                {showRequests ? (
                  <section className="staff-panel" aria-labelledby="house-requests">
                    <div className="staff-panel__head">
                      <StaffHeadingWithInfo
                        id="house-requests"
                        title="Guest requests"
                        info={
                          modules.guestRequestApproval
                            ? "Guest submissions land pending — desk Approves or Declines. Then mark done when finished."
                            : "Late checkout, room moves, towels — open → approve / decline → done."
                        }
                        after={
                          modules.guestRequestApproval && pendingApprovals > 0 ? (
                            <StatusChip tone="warning">
                              {pendingApprovals} pending
                            </StatusChip>
                          ) : openRequests > 0 ? (
                            <StatusChip tone="warning">
                              {openRequests} open
                            </StatusChip>
                          ) : (
                            <StatusChip tone="success">Clear</StatusChip>
                          )
                        }
                      />
                    </div>
                    <StaffGuestRequestPanel
                      requests={requests}
                      requireApproval={modules.guestRequestApproval}
                    />
                  </section>
                ) : null}

                {showIncidents ? (
                  <section
                    className="staff-panel"
                    aria-labelledby="house-incidents"
                  >
                    <div className="staff-panel__head">
                      <StaffHeadingWithInfo
                        id="house-incidents"
                        title="Incident reports"
                        info="Staff-only log — injury, theft, conflict, medical. Open → reviewed → closed. Never shown to guests."
                        after={
                          openIncidents > 0 ? (
                            <StatusChip tone="warning">
                              {openIncidents} open
                            </StatusChip>
                          ) : (
                            <StatusChip tone="success">Clear</StatusChip>
                          )
                        }
                      />
                    </div>
                    <StaffIncidentPanel incidents={incidents} />
                  </section>
                ) : null}

                {showDailyClose && closeDraft ? (
                  <section
                    className="staff-panel"
                    aria-labelledby="house-daily-close"
                  >
                    <div className="staff-panel__head">
                      <StaffHeadingWithInfo
                        id="house-daily-close"
                        title="End-of-day close"
                        info="Closing ritual: freeze occupancy, open faults, pending requests, open incidents, and pinned handover notes into a dated snapshot."
                        after={
                          todayClosed ? (
                            <StatusChip tone="success">Closed today</StatusChip>
                          ) : (
                            <StatusChip tone="neutral">Open</StatusChip>
                          )
                        }
                      />
                    </div>
                    <StaffDailyClosePanel
                      draft={closeDraft}
                      snapshots={closeSnapshots}
                      todayClosed={todayClosed}
                    />
                  </section>
                ) : null}
              </div>
            </section>
          </>
        )}
      </main>
    </StaffPageShell>
  );
}
