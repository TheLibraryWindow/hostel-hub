import type { Metadata } from "next";
import Link from "next/link";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import {
  StaffHouseOpsShell,
  type HouseOpsPanelData,
  type HouseOpsSectionMeta,
} from "@/components/staff/StaffHouseOpsShell";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { beds as allBeds, rooms as allRooms } from "@/data/demo/seed";
import {
  buildDailyCloseDraft,
  listBedTurns,
  listDailyCloseSnapshots,
  listFaultTickets,
  listGuestRequests,
  listIncidentReports,
  listLostFoundItems,
} from "@/data/demo/house-ops-store";
import {
  getStaffHostel,
  listHandoverNotes,
} from "@/data/demo/staff-store";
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
  const showHandover =
    modules.shiftHandover && hasStaffCapability(session.role, "handover");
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
    (showHandover || hasHouseFloorModules(modules)) &&
    (showHandover ||
      showFaults ||
      showTurns ||
      showLostFound ||
      showRequests ||
      showIncidents ||
      showDailyClose);
  const canAdmin = hasStaffCapability(session.role, "admin");

  const handoverNotes = showHandover ? listHandoverNotes(hostel.id) : [];
  const tickets = showFaults ? listFaultTickets(hostel.id) : [];
  const turns = showTurns ? await listBedTurns(hostel.id) : [];
  const lostFound = showLostFound ? listLostFoundItems(hostel.id) : [];
  const requests = showRequests ? listGuestRequests(hostel.id) : [];
  const incidents = showIncidents ? listIncidentReports(hostel.id) : [];
  const closeDraft = showDailyClose ? await buildDailyCloseDraft(hostel.id) : null;
  const closeSnapshots = showDailyClose
    ? listDailyCloseSnapshots(hostel.id)
    : [];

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

  const openHandover = handoverNotes.filter((n) => !n.resolved).length;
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

  const sections: HouseOpsSectionMeta[] = [];

  if (showHandover) {
    sections.push({
      id: "handover",
      title: "Shift handover",
      metricLabel: "Handover",
      metricValue: String(openHandover),
      hasOpenWork: openHandover > 0,
      chipTone: openHandover > 0 ? "warning" : "success",
      chipText: openHandover > 0 ? `${openHandover} open` : "Clear",
    });
  }
  if (showFaults) {
    sections.push({
      id: "faults",
      title: "Fault / repair",
      metricLabel: "Faults",
      metricValue: String(openFaults),
      hasOpenWork: openFaults > 0,
      chipTone: openFaults > 0 ? "warning" : "success",
      chipText: openFaults > 0 ? `${openFaults} open` : "Clear",
    });
  }
  if (showTurns) {
    sections.push({
      id: "turns",
      title: "Bed turns",
      metricLabel: "Turns",
      metricValue: String(activeTurns),
      hasOpenWork: activeTurns > 0,
      chipTone: activeTurns > 0 ? "warning" : "success",
      chipText: activeTurns > 0 ? `${activeTurns} active` : "Clear",
    });
  }
  if (showLostFound) {
    sections.push({
      id: "lost",
      title: "Lost & found",
      metricLabel: "L&F",
      metricValue: String(foundItems),
      hasOpenWork: foundItems > 0,
      chipTone: foundItems > 0 ? "warning" : "success",
      chipText: foundItems > 0 ? `${foundItems} found` : "Clear",
    });
  }
  if (showRequests) {
    const reqCount = modules.guestRequestApproval
      ? pendingApprovals
      : openRequests;
    sections.push({
      id: "requests",
      title: "Guest requests",
      metricLabel: modules.guestRequestApproval ? "Pending" : "Requests",
      metricValue: String(reqCount),
      hasOpenWork: reqCount > 0,
      chipTone: reqCount > 0 ? "warning" : "success",
      chipText: modules.guestRequestApproval
        ? reqCount > 0
          ? `${reqCount} pending`
          : "Clear"
        : reqCount > 0
          ? `${reqCount} open`
          : "Clear",
    });
  }
  if (showIncidents) {
    sections.push({
      id: "incidents",
      title: "Incident reports",
      metricLabel: "Incidents",
      metricValue: String(openIncidents),
      hasOpenWork: openIncidents > 0,
      chipTone: openIncidents > 0 ? "warning" : "success",
      chipText: openIncidents > 0 ? `${openIncidents} open` : "Clear",
    });
  }
  if (showDailyClose && closeDraft) {
    sections.push({
      id: "close",
      title: "End-of-day close",
      metricLabel: "Day close",
      metricValue: todayClosed ? "Done" : "—",
      hasOpenWork: !todayClosed,
      chipTone: todayClosed ? "success" : "neutral",
      chipText: todayClosed ? "Closed today" : "Open",
    });
  }

  const panelData: HouseOpsPanelData = {
    handoverNotes,
    tickets,
    turns,
    beds,
    lostFound,
    requests,
    requireApproval: modules.guestRequestApproval,
    incidents,
    closeDraft,
    closeSnapshots,
    todayClosed,
  };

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
            info="One queue at a time. Tap a count to open it — remembered for this staff role on this device."
          />
          {hasStaffCapability(session.role, "roster") ? (
            <nav
              className="staff-ops__btn-row staff-desk__jumps"
              aria-label="Quick links"
            >
              <Link href="/staff" className="staff-ops__ghost">
                Back to desk
              </Link>
            </nav>
          ) : null}
        </header>

        {!showHouseNav ? (
          <section className="staff-panel" aria-labelledby="house-empty">
            <StaffHeadingWithInfo
              id="house-empty"
              title="No House modules on"
              info="This hostel has turned off house queues — or your role can’t open them."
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
          <StaffHouseOpsShell
            hostelId={hostel.id}
            staffRole={session.role}
            sections={sections}
            panelData={panelData}
          />
        )}
      </main>
    </StaffPageShell>
  );
}
