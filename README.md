# HostelHub

Digital operating system for independent hostels, and a personal travel companion for guests.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- Prisma 6 + PostgreSQL (Neon) — Phase 0 tenancy · Phase 1 Arrivals inventory
- Auth.js (NextAuth v5) — staff email/password (+ magic link when Resend is configured)

## Phase 0 — Postgres tenancy (dual-run)

House ops (faults, bed turns, L&F, meet/events) still use the JSON live-db (`USE_LIVE_DB=true` by default). Staff **accounts**, inventory, stays, and PINs use Postgres when `DATABASE_URL` is set.

1. Copy [`.env.example`](.env.example) → `.env`
2. Set `DATABASE_URL` (Neon `sslmode=require`, or local e.g. `postgresql://postgres:postgres@localhost:5432/hostel_hub?sslmode=disable`) and `AUTH_SECRET`
3. `npm run db:migrate` (or `db:push`) then `npm run db:seed`
4. Open [/staff/sign-in](http://localhost:3000/staff/sign-in) — `owner@garden.demo` / `garden-owner-demo`

PIN demo desk remains at [/staff/access](http://localhost:3000/staff/access) (hostel code + staff PIN). Both paths land on the same Desk.

## Phase 1 — Inventory + Arrivals on Postgres

When `DATABASE_URL` is set, **Arrivals** bookings and room/bed inventory use Postgres (set `ARRIVALS_STORE=live` to keep Arrivals on JSON for fast local demos). Without `DATABASE_URL`, Arrivals falls back to the JSON store.

## Phase 2 — Stays + Travellers + folio

When `DATABASE_URL` is set, guest **stays**, PIN unlock, traveller CRM, and folio/pay use Postgres (via the stays facade). Assign bed → check-in still issues a PIN; Garden demo reset reseeds both live-db and Postgres stays. House ops / meet / events remain on live-db for now.

## Sales demo (walkthrough)

Open [/demo](http://localhost:3000/demo):

- Seeds a Garden Hostel booking and opens with a **Booking.com** confirmation stage, then hostel email, then the **live** guest app
- White coach cards + darkened page spotlight on the relevant UI
- Desktop layout on desktop, phone layout on phone (DemoToolbar hidden during the tour)
- Next / Back (or arrow keys); End exits; Replay resets and starts again

**Booking → Check-in → Guest experience**

1. Booking.com confirmation (stage — not HostelHub)
2. Hostel email with app link (stage)
3. Pre-arrival trip (live app, no PIN)
4. Staff Arrivals: assign bed → check-in grants PIN
5. Guest access with that PIN
6. House → Info → Out → Events → People → You


## Desk demo story (hostel-first GTM)

1. Run `npm run dev`
2. Staff: [http://localhost:3000/staff/access](http://localhost:3000/staff/access) — pick a role or use PINs below
3. **Desk** — calm overview: needs beds, pending check-ins, house work
4. **Arrivals** — sample Booking.com bookings (Simulation) land without a bed
5. **Assign bed** on Sofia or Tom → HostelHub issues a stay PIN
6. **Check in** on Arrivals → guest app unlocks (House / Out / People / You)
7. **Guests** — in-house roster by room; **Check out** frees the bed for the next arrival
8. **Walk-in** — fallback only when there is no OTA/phone booking (QR + issue stay)
9. **House** — faults, bed turns, L&F, requests (Housekeeping lands here)

Guest path: open [/guest/access](http://localhost:3000/guest/access)?code=GARDEN-MAD, enter the stay PIN from Arrivals / Walk-in.

OTA imports are **Simulation only** — no live Booking.com or Airbnb connection in this demo.

### Demo credentials

| Role | Hostel code | PIN | Behaviour |
|------|-------------|-----|-----------|
| Guest (fast path) | `GARDEN-MAD` | `482916` | Maya — already checked in, full unlock |
| Guest (desk story) | `GARDEN-MAD` | `391047` | River — pending on Arrivals until staff Check in |
| Staff · Owner | `GARDEN-MAD` | `719300` | Full desk + Admin |
| Staff · Reception | `GARDEN-MAD` | `719301` | Desk + House ops, no Admin |
| Staff · Housekeeping | `GARDEN-MAD` | `719302` | Floor queues only |

Demo credentials are sample data only and are not a production security model.

### Day-one packaging (House ops)

| Plan | House ops included |
|------|--------------------|
| Starter | Handover + fault tickets |
| Growth | + bed turns, lost & found, guest requests |
| Pro | + incidents, end-of-day close, staff roles |

Garden demo runs as **Pro** so the full ops story is visible.

## Current routes

| Route | Purpose |
|-------|---------|
| `/` | Public entry / brand landing |
| `/demo` | Guest journey walkthrough (live app + coach cards) |
| `/guest/access` | Guest PIN login (`?code=` prefills hostel code) |
| `/guest` | House / trip essentials (or pre-check-in trip info) |
| `/guest/stay` | Stay essentials |
| `/guest/out` | City + happenings map (locked until check-in) |
| `/guest/explore` | Redirects to Out |
| `/guest/events` | Redirects to Out happening |
| `/guest/meet` | People feed (locked until check-in) |
| `/guest/you` | Traveller profile for the active stay |
| `/staff/access` | Staff role / PIN login (live-db demo) |
| `/staff/sign-in` | Auth.js email staff login (Postgres) |
| `/staff` | Desk overview — metrics + needs-you links |
| `/staff/arrivals` | Bookings → assign bed → PIN → check-in |
| `/staff/guests` | In-house roster + check out |
| `/staff/invite` | Walk-in — QR / issue stay (no OTA booking) |
| `/staff/house` | House ops queues |
| `/staff/events` | What’s on Out |
| `/staff/setup` | Hostel profile onboarding / edit |
| `/staff/appearance` | Guest app colours & branding hooks |
| `/staff/admin/*` | Owner configuration (profile, modules, guide…) |
