# HostelHub

Digital operating system for independent hostels, and a personal travel companion for guests.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4

## Desk demo story (hostel-first GTM)

1. Run `npm run dev`
2. Staff: [http://localhost:3000/staff/access](http://localhost:3000/staff/access) — `GARDEN-MAD` / `719300`
3. **Setup** — edit hostel name, address, Wi‑Fi, door codes, check-in times
4. **Invite** — show QR / link (`/guest/access?code=GARDEN-MAD`) + printable PIN
5. Guest scans or opens the link, enters stay PIN
6. **Guests** roster — tap **Check in** on a pending arrival to unlock House / Out / People

### Demo credentials

| Role | Hostel code | PIN | Behaviour |
|------|-------------|-----|-----------|
| Guest (fast path) | `GARDEN-MAD` | `482916` | Maya — already checked in, full unlock |
| Guest (desk story) | `GARDEN-MAD` | `391047` | River — pending until staff Check in |
| Staff | `GARDEN-MAD` | `719300` | Reception control center |

Demo credentials are sample data only and are not a production security model.

## Current routes

| Route | Purpose |
|-------|---------|
| `/` | Public entry / brand landing |
| `/guest/access` | Guest PIN login (`?code=` prefills hostel code) |
| `/guest` | House / trip essentials (or pre-check-in trip info) |
| `/guest/stay` | Stay essentials |
| `/guest/out` | City + happenings map (locked until check-in) |
| `/guest/explore` | Redirects to Out |
| `/guest/events` | Redirects to Out happening |
| `/guest/meet` | People feed (locked until check-in) |
| `/guest/you` | Traveller profile for the active stay |
| `/staff/access` | Reception desk login |
| `/staff` | Control center overview |
| `/staff/setup` | Hostel profile onboarding / edit |
| `/staff/invite` | QR, short link, printable PINs |
| `/staff/guests` | Roster + Check in unlock |
| `/staff/appearance` | Guest app colours & branding hooks |
| `/staff/house` | House content & announcements |
