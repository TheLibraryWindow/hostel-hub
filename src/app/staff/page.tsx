import type { Metadata } from "next";
import Link from "next/link";
import {
  StaffCheckInButton,
  StaffQuickAnnounceForm,
} from "@/components/staff/StaffDeskActions";
import { StaffHandoverPanel } from "@/components/staff/StaffHandoverPanel";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  beds as allBeds,
  DEMO_HOSTEL_CODE,
  DEMO_PENDING_PIN,
  DEMO_STAY_PIN,
  events as allEvents,
  getActiveStaysForHostel,
  getTravellerById,
  recommendations as allRecommendations,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  getStaffHostel,
  listHandoverNotes,
  listHouseInfoCards,
  listStaffAnnouncements,
} from "@/data/demo/staff-store";
import { countOpenHouseOps } from "@/data/demo/house-ops-store";
import { getPendingStaysLive } from "@/data/demo/stay-store";
import {
  dealKindLabel,
  formatStayDate,
  formatTime,
  isSameLocalDay,
} from "@/lib/guest";
import {
  hasHouseFloorModules,
  resolveHouseOpsModules,
} from "@/lib/house-ops-modules";
import { hasScoutedDeals, subscriptionTierLabel } from "@/lib/plans";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Reception desk",
};

export default async function StaffOverviewPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const modules = resolveHouseOpsModules(hostel);
  const showHouseNav = hasHouseFloorModules(modules);

  const activeStays = getActiveStaysForHostel(hostel.id);
  const pendingStays = getPendingStaysLive(hostel.id);
  const announcements = listStaffAnnouncements(hostel.id);
  const handoverNotes = modules.shiftHandover
    ? listHandoverNotes(hostel.id)
    : [];
  const infoCards = listHouseInfoCards(hostel.id);
  const now = new Date();

  const liveNotices = announcements.filter(
    (a) => new Date(a.startsAt) <= now && new Date(a.endsAt) >= now,
  );
  const openHandover = handoverNotes.filter((n) => !n.resolved);
  const pinnedHandover = openHandover.filter((n) => n.pinned).length;
  const leavingToday = activeStays.filter((s) =>
    isSameLocalDay(s.checkOut, now),
  );
  const houseOps = countOpenHouseOps(hostel.id, modules);
  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const bedCount = allBeds.filter((b) => roomIds.has(b.roomId)).length;
  const occupied = activeStays.length;

  const dealsLive = hasScoutedDeals(hostel.subscriptionTier);
  const dealEvents = allEvents.filter(
    (e) => e.hostelId === hostel.id && e.deal,
  );
  const dealPlaces = allRecommendations.filter(
    (r) => r.hostelId === hostel.id && r.deal,
  );
  const dealCount = dealEvents.length + dealPlaces.length;
  const tierLabel = subscriptionTierLabel(
    hostel.subscriptionTier ?? "starter",
  );

  const todayEvents = allEvents
    .filter(
      (e) => e.hostelId === hostel.id && isSameLocalDay(e.startsAt, now),
    )
    .sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );

  const pendingRows = pendingStays.flatMap((stay) => {
    const traveller = getTravellerById(stay.travellerId);
    const room = hostelRooms.find((r) => r.id === stay.roomId);
    if (!traveller || !room) return [];
    return [
      {
        stayId: stay.id,
        firstName: traveller.firstName,
        roomName: room.name,
        checkInLabel: formatStayDate(stay.checkIn),
        demoPin: stay.demoPin,
      },
    ];
  });

  const inHousePreview = activeStays.slice(0, 6).flatMap((stay) => {
    const traveller = getTravellerById(stay.travellerId);
    const room = hostelRooms.find((r) => r.id === stay.roomId);
    if (!traveller || !room) return [];
    return [
      {
        stayId: stay.id,
        firstName: traveller.firstName,
        roomName: room.name,
        checkOutLabel: formatStayDate(stay.checkOut),
      },
    ];
  });

  return (
    <StaffPageShell hostelName={hostel.name} showHouseNav={showHouseNav}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head staff-desk__home-head">
          <p className="staff-kicker">Staff desk</p>
          <StaffHeadingWithInfo
            as="h1"
            titleClassName="staff-page-title"
            title="Run the house"
            info="Day-to-day ops: check-ins, PINs, handover notes, house work and notices. Guest nights and deals sit lower — still visible, never in the way. Hostel configuration lives under Admin."
          />
          <nav className="staff-ops__btn-row staff-desk__jumps" aria-label="Quick links">
            {showHouseNav ? (
              <Link href="/staff/house" className="staff-ops__primary">
                House ops
              </Link>
            ) : null}
            <Link href="/staff/invite" className="staff-ops__ghost">
              Invite
            </Link>
            <Link href="/staff/guests" className="staff-ops__ghost">
              Guests
            </Link>
            <Link href="/staff/admin" className="staff-ops__ghost">
              Admin settings
            </Link>
          </nav>
        </header>

        <section className="staff-desk__metrics" aria-label="Today at a glance">
          <div className="staff-desk__metric staff-desk__metric--attention">
            <p className="staff-kicker">Needs you</p>
            <p className="staff-desk__metric-value">{pendingRows.length}</p>
            <p className="type-caption">
              Pending arrival{pendingRows.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">In the house</p>
            <p className="staff-desk__metric-value">{occupied}</p>
            <p className="type-caption">
              of {bedCount} beds · {hostelRooms.length} rooms
            </p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">Leaving today</p>
            <p className="staff-desk__metric-value">{leavingToday.length}</p>
            <p className="type-caption">Check-out by {hostel.checkoutTime}</p>
          </div>
          <div className="staff-desk__metric">
            <p className="staff-kicker">Live notices</p>
            <p className="staff-desk__metric-value">{liveNotices.length}</p>
            <p className="type-caption">On guest House now</p>
          </div>
          {modules.shiftHandover ? (
            <div className="staff-desk__metric">
              <p className="staff-kicker">Handover</p>
              <p className="staff-desk__metric-value">{openHandover.length}</p>
              <p className="type-caption">
                {pinnedHandover > 0
                  ? `${pinnedHandover} pinned open`
                  : "Open notes for next shift"}
              </p>
            </div>
          ) : null}
          {showHouseNav ? (
            <div className="staff-desk__metric">
              <p className="staff-kicker">House work</p>
              <p className="staff-desk__metric-value">
                {houseOps.openFaults +
                  houseOps.dirtyOrCleaning +
                  (modules.guestRequestApproval
                    ? houseOps.pendingApprovals
                    : 0) +
                  houseOps.openIncidents}
              </p>
              <p className="type-caption">
                {[
                  modules.faultTickets
                    ? `${houseOps.openFaults} fault${houseOps.openFaults === 1 ? "" : "s"}`
                    : null,
                  modules.bedTurns
                    ? `${houseOps.dirtyOrCleaning} turn${houseOps.dirtyOrCleaning === 1 ? "" : "s"}`
                    : null,
                  modules.guestRequestApproval && houseOps.pendingApprovals > 0
                    ? `${houseOps.pendingApprovals} pending`
                    : null,
                  modules.incidentReports
                    ? `${houseOps.openIncidents} incident${houseOps.openIncidents === 1 ? "" : "s"}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Queues clear"}
              </p>
            </div>
          ) : null}
        </section>

        {/* —— Ops: run the desk —— */}
        <section className="staff-desk__zone" aria-labelledby="desk-ops-zone">
          <div className="staff-desk__zone-head">
            <StaffHeadingWithInfo
              id="desk-ops-zone"
              as="h2"
              titleClassName="staff-desk__zone-title"
              title="On the desk"
              info="Essentials for a smooth shift — unlock arrivals, hand out access, leave handover notes, post house notices, glance who’s already in."
            />
          </div>

          <div className="staff-desk staff-desk--ops">
            <section
              className="staff-panel staff-desk__attention"
              aria-labelledby="desk-arrivals"
            >
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-arrivals"
                  title="Arrivals waiting"
                  info="Check in to unlock House, Out and People on their phone."
                  after={
                    pendingRows.length > 0 ? (
                      <StatusChip tone="warning">Action</StatusChip>
                    ) : (
                      <StatusChip tone="success">Clear</StatusChip>
                    )
                  }
                />
              </div>

              {pendingRows.length === 0 ? (
                <p className="staff-hint">No pending arrivals.</p>
              ) : (
                <ul className="staff-desk__list">
                  {pendingRows.map((row) => (
                    <li key={row.stayId} className="staff-desk__row">
                      <div className="min-w-0">
                        <p className="type-body-sm font-semibold text-text-primary">
                          {row.firstName}
                        </p>
                        <p className="type-caption">
                          {row.roomName} · arrives {row.checkInLabel}
                        </p>
                        <p className="mt-1 type-caption">
                          Stay PIN{" "}
                          <code className="staff-desk__pin">{row.demoPin}</code>
                        </p>
                      </div>
                      <StaffCheckInButton stayId={row.stayId} />
                    </li>
                  ))}
                </ul>
              )}

              <div className="staff-panel__footer">
                <p className="staff-hint">
                  Demo pending PIN{" "}
                  <code className="staff-desk__pin">{DEMO_PENDING_PIN}</code>
                </p>
                <Link href="/staff/guests" className="staff-ops__ghost">
                  Full roster
                </Link>
              </div>
            </section>

            {modules.shiftHandover ? (
              <section
                className="staff-panel staff-desk__handover"
                aria-labelledby="desk-handover"
              >
                <div className="staff-panel__head">
                  <StaffHeadingWithInfo
                    id="desk-handover"
                    title="Shift handover"
                    info="Running book for night→day continuity — pin what the next desk must see, resolve what’s done. Demo notes stay in memory."
                    after={
                      openHandover.length > 0 ? (
                        <StatusChip tone="warning">
                          {openHandover.length} open
                        </StatusChip>
                      ) : (
                        <StatusChip tone="success">Clear</StatusChip>
                      )
                    }
                  />
                </div>
                <StaffHandoverPanel notes={handoverNotes} />
              </section>
            ) : null}

            <section className="staff-panel" aria-labelledby="desk-invite">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-invite"
                  title="Issue guest access"
                  info="QR or short link with hostel code prefilled — hand them a stay PIN at the desk."
                />
              </div>
              <dl className="staff-desk__creds">
                <div>
                  <dt className="type-label text-text-muted">Hostel code</dt>
                  <dd className="staff-desk__pin">{DEMO_HOSTEL_CODE}</dd>
                </div>
                <div>
                  <dt className="type-label text-text-muted">Fast-path PIN</dt>
                  <dd className="staff-desk__pin">{DEMO_STAY_PIN}</dd>
                  <p className="mt-1 type-caption">Maya · checked in</p>
                </div>
                <div>
                  <dt className="type-label text-text-muted">Pending PIN</dt>
                  <dd className="staff-desk__pin">{DEMO_PENDING_PIN}</dd>
                  <p className="mt-1 type-caption">River · needs Check in</p>
                </div>
              </dl>
              <div className="staff-ops__btn-row mt-4">
                <Link href="/staff/invite" className="staff-ops__primary">
                  Open invite desk
                </Link>
                <Link href="/guest/access" className="staff-ops__ghost">
                  Guest unlock
                </Link>
              </div>
            </section>

            <section className="staff-panel" aria-labelledby="desk-notice">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-notice"
                  title="Post a notice"
                  info="Staff desk capability — one message for every phone in the house: kitchen hours, rooftop social, water cut."
                />
              </div>
              <StaffQuickAnnounceForm infoCards={infoCards} />
              {liveNotices.length > 0 ? (
                <ul className="mt-4 space-y-3" aria-label="Live notices">
                  {liveNotices.slice(0, 2).map((a) => (
                    <li key={a.id} className="staff-notice">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="type-body-sm font-medium">{a.title}</p>
                        <StatusChip
                          tone={a.priority === "high" ? "warning" : "neutral"}
                        >
                          Live
                        </StatusChip>
                      </div>
                      <p className="mt-1 type-caption text-text-secondary">
                        {a.message}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="staff-panel__footer">
                <p className="staff-hint">Longer house content lives in Admin.</p>
                <Link href="/staff/admin/guide" className="staff-ops__ghost">
                  Edit guide cards
                </Link>
              </div>
            </section>

            <section className="staff-panel" aria-labelledby="desk-house">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-house"
                  title="Who’s in"
                  info="Guests already checked in — Wi‑Fi and door notes are on their phones."
                />
              </div>
              {inHousePreview.length === 0 ? (
                <p className="staff-hint">No guests checked in yet.</p>
              ) : (
                <ul className="staff-desk__list staff-desk__list--compact">
                  {inHousePreview.map((row) => (
                    <li
                      key={row.stayId}
                      className="staff-desk__row staff-desk__row--compact"
                    >
                      <div className="min-w-0">
                        <p className="type-body-sm font-medium">
                          {row.firstName}
                        </p>
                        <p className="type-caption">
                          {row.roomName} · out {row.checkOutLabel}
                        </p>
                      </div>
                      <StatusChip tone="success">In</StatusChip>
                    </li>
                  ))}
                </ul>
              )}
              <div className="staff-panel__footer">
                <p className="staff-hint">
                  {occupied > inHousePreview.length
                    ? `+${occupied - inHousePreview.length} more on the roster`
                    : `${occupied} guest${occupied === 1 ? "" : "s"} in total`}
                </p>
                <Link href="/staff/guests" className="staff-ops__ghost">
                  View by room
                </Link>
              </div>
            </section>

            {showHouseNav ? (
              <section
                className="staff-panel staff-desk__house-glance"
                aria-labelledby="desk-house-ops"
              >
                <div className="staff-panel__head">
                  <StaffHeadingWithInfo
                    id="desk-house-ops"
                    title="House ops"
                    info="Enabled floor queues for this hostel — sticky-note killers."
                    after={
                      houseOps.openFaults +
                        houseOps.dirtyOrCleaning +
                        houseOps.foundItems +
                        houseOps.openRequests +
                        houseOps.openIncidents >
                      0 ? (
                        <StatusChip tone="warning">Needs desk</StatusChip>
                      ) : (
                        <StatusChip tone="success">Clear</StatusChip>
                      )
                    }
                  />
                </div>
                <ul className="staff-desk__list staff-desk__list--compact">
                  {modules.faultTickets ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">Fault tickets</p>
                      <StatusChip
                        tone={houseOps.openFaults > 0 ? "warning" : "success"}
                      >
                        {houseOps.openFaults} open
                      </StatusChip>
                    </li>
                  ) : null}
                  {modules.bedTurns ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">Bed turns</p>
                      <StatusChip
                        tone={
                          houseOps.dirtyOrCleaning > 0 ? "warning" : "success"
                        }
                      >
                        {houseOps.dirtyOrCleaning} active
                      </StatusChip>
                    </li>
                  ) : null}
                  {modules.lostFound ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">Lost &amp; found</p>
                      <StatusChip
                        tone={houseOps.foundItems > 0 ? "warning" : "neutral"}
                      >
                        {houseOps.foundItems} found
                      </StatusChip>
                    </li>
                  ) : null}
                  {modules.guestRequests ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">
                        {modules.guestRequestApproval
                          ? "Pending approvals"
                          : "Guest requests"}
                      </p>
                      <StatusChip
                        tone={
                          (modules.guestRequestApproval
                            ? houseOps.pendingApprovals
                            : houseOps.openRequests) > 0
                            ? "warning"
                            : "success"
                        }
                      >
                        {modules.guestRequestApproval
                          ? `${houseOps.pendingApprovals} pending`
                          : `${houseOps.openRequests} open`}
                      </StatusChip>
                    </li>
                  ) : null}
                  {modules.incidentReports ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">Incidents</p>
                      <StatusChip
                        tone={
                          houseOps.openIncidents > 0 ? "warning" : "success"
                        }
                      >
                        {houseOps.openIncidents} open
                      </StatusChip>
                    </li>
                  ) : null}
                  {modules.dailyClose ? (
                    <li className="staff-desk__row staff-desk__row--compact">
                      <p className="type-body-sm font-medium">End-of-day close</p>
                      <StatusChip tone="neutral">On House</StatusChip>
                    </li>
                  ) : null}
                </ul>
                <div className="staff-panel__footer">
                  <p className="staff-hint">
                    {modules.bedTurns
                      ? `${leavingToday.length} departure${leavingToday.length === 1 ? "" : "s"} feed bed turns today`
                      : "Configure modules under Admin → House ops."}
                  </p>
                  <Link href="/staff/house" className="staff-ops__primary">
                    Open House
                  </Link>
                </div>
              </section>
            ) : null}
          </div>
        </section>

        {/* —— Social / fun: visible, secondary —— */}
        <section
          className="staff-desk__zone staff-desk__zone--social"
          aria-labelledby="desk-social-zone"
        >
          <div className="staff-desk__zone-head">
            <StaffHeadingWithInfo
              id="desk-social-zone"
              as="h2"
              titleClassName="staff-desk__zone-title"
              title="Guest energy"
              info="The fun side of the house — tonight’s events, scouted deals, and what guests see on Out and People. Useful for owners; not blocking the desk."
            />
          </div>

          <div className="staff-desk staff-desk--social">
            <section className="staff-panel" aria-labelledby="desk-events">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-events"
                  title="Today’s events"
                  info="Hostel and nearby plans guests can join from Out. Preview the guest view anytime."
                  after={
                    <StatusChip tone="accent">
                      {todayEvents.length} today
                    </StatusChip>
                  }
                />
              </div>
              {todayEvents.length === 0 ? (
                <p className="staff-hint">Nothing scheduled for today.</p>
              ) : (
                <ul className="staff-desk__list staff-desk__list--compact">
                  {todayEvents.slice(0, 4).map((event) => (
                    <li
                      key={event.id}
                      className="staff-desk__row staff-desk__row--compact"
                    >
                      <div className="min-w-0">
                        <p className="type-body-sm font-medium">{event.title}</p>
                        <p className="type-caption">
                          {formatTime(event.startsAt)} · {event.location}
                        </p>
                      </div>
                      {event.deal ? (
                        <StatusChip tone="info">Deal</StatusChip>
                      ) : event.featured ? (
                        <StatusChip tone="accent">Featured</StatusChip>
                      ) : (
                        <StatusChip tone="neutral">Live</StatusChip>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div className="staff-panel__footer">
                <Link href="/guest/out" className="staff-ops__ghost">
                  Preview guest Out
                </Link>
              </div>
            </section>

            <section className="staff-panel" aria-labelledby="desk-deals">
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-deals"
                  title="Scouted nights & deals"
                  info={
                    dealsLive
                      ? "Pro · deals curated for your guests. They open them on Out."
                      : `Scouted venue deals are a Pro benefit. Current plan: ${tierLabel}.`
                  }
                  after={
                    dealsLive ? (
                      <StatusChip tone="accent">Pro</StatusChip>
                    ) : (
                      <StatusChip tone="neutral">Locked</StatusChip>
                    )
                  }
                />
              </div>
              {dealsLive && dealCount > 0 ? (
                <ul className="staff-desk__list staff-desk__list--compact">
                  {dealEvents.slice(0, 3).map((event) => (
                    <li
                      key={event.id}
                      className="staff-desk__row staff-desk__row--compact"
                    >
                      <div className="min-w-0">
                        <p className="type-body-sm font-medium">{event.title}</p>
                        <p className="type-caption">
                          {event.deal ? dealKindLabel(event.deal.kind) : "Deal"}
                          {event.deal ? ` · ${event.deal.offerLabel}` : ""}
                        </p>
                      </div>
                      {event.deal?.isExample ? (
                        <StatusChip tone="info">Example</StatusChip>
                      ) : (
                        <StatusChip tone="success">Live</StatusChip>
                      )}
                    </li>
                  ))}
                  {dealPlaces.slice(0, 2).map((place) => (
                    <li
                      key={place.id}
                      className="staff-desk__row staff-desk__row--compact"
                    >
                      <div className="min-w-0">
                        <p className="type-body-sm font-medium">{place.name}</p>
                        <p className="type-caption">
                          {place.deal ? dealKindLabel(place.deal.kind) : "Deal"}
                          {place.deal ? ` · ${place.deal.offerLabel}` : ""}
                        </p>
                      </div>
                      <StatusChip tone="info">Venue</StatusChip>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="staff-hint">
                  No scouted deals listed for this demo plan.
                </p>
              )}
              <div className="staff-panel__footer">
                <p className="staff-hint">
                  {dealsLive
                    ? `${dealCount} offer${dealCount === 1 ? "" : "s"} on guest Out`
                    : "Upgrade path · demo only"}
                </p>
                <Link href="/guest/out?layer=deals" className="staff-ops__ghost">
                  Preview Deals
                </Link>
              </div>
            </section>

            <section
              className="staff-panel staff-desk__community"
              aria-labelledby="desk-community"
            >
              <div className="staff-panel__head">
                <StaffHeadingWithInfo
                  id="desk-community"
                  title="Guest community"
                  info={`${occupied} guest${occupied === 1 ? "" : "s"} in-house can meet on People. You don’t moderate from here — just know the vibe is live.`}
                />
              </div>
              <p className="staff-desk__community-stat">
                <span className="staff-desk__metric-value">{occupied}</span>
                <span className="type-caption">
                  in-house · People is where they connect
                </span>
              </p>
              <div className="staff-panel__footer staff-ops__btn-row">
                <Link href="/guest/meet" className="staff-ops__ghost">
                  Preview People
                </Link>
                <Link href="/staff/guests" className="staff-ops__ghost">
                  Roster
                </Link>
              </div>
            </section>
          </div>
        </section>

        <aside className="staff-desk__pitch" aria-label="Sales demo tip">
          <div>
            <p className="staff-kicker">Thirty-second path</p>
            <p className="mt-2 type-body-sm text-text-secondary">
              {showHouseNav
                ? "Check River in → open House ops → flip a bed turn → leave a handover note. Desk stays calm; the house still feels alive."
                : "Check River in → hand a PIN → leave a notice. Turn on House modules under Admin when this hostel needs floor queues."}
            </p>
          </div>
          <div className="staff-ops__btn-row">
            {showHouseNav ? (
              <Link href="/staff/house" className="staff-ops__primary">
                Open House ops
              </Link>
            ) : (
              <Link href="/staff/admin/modules" className="staff-ops__primary">
                House ops modules
              </Link>
            )}
            <Link href="/guest" className="staff-ops__ghost">
              Preview guest House
            </Link>
          </div>
        </aside>
      </main>
    </StaffPageShell>
  );
}
