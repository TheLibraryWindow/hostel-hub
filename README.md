# HostelHub

Digital operating system for independent hostels, and a personal travel companion for guests.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4

## Demo guest access

1. Run `npm run dev`
2. Open [http://localhost:3000](http://localhost:3000)
3. Choose **Guest access** / **Open a stay**
4. Use hostel code `GARDEN-MAD` and PIN `482916` (pre-filled on `/guest/access`)

## Demo reception access

1. Open [http://localhost:3000/staff/access](http://localhost:3000/staff/access)
2. Use hostel code `GARDEN-MAD` and staff PIN `719300` (pre-filled)
3. Edit house content and publish announcements — guest Stay / Home pick up the demo changes

Demo credentials are sample data only and are not a production security model.

## Current routes

| Route | Purpose |
|-------|---------|
| `/` | Public entry / brand landing |
| `/guest/access` | Guest PIN login |
| `/guest` | Guest home |
| `/guest/stay` | Stay essentials |
| `/guest/explore` | City guide (demo content) |
| `/guest/events` | Events list |
| `/guest/meet` | Stay-scoped Meet feed |
| `/guest/you` | Traveller profile for the active stay |
| `/staff/access` | Reception desk login |
| `/staff` | Reception dashboard / house content |
