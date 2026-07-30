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
3. Choose **Guest access** / **Try the demo**
4. Use hostel code `GARDEN-MAD` and PIN `482916` (pre-filled)

Demo credentials are sample data only and are not a production security model.

## Current routes

| Route | Purpose |
|-------|---------|
| `/` | Public entry / brand landing (foundation) |
| `/guest/access` | Guest PIN login |
| `/guest` | Guest home |
| `/guest/stay` | Stay essentials |
| `/guest/explore` | City guide (demo content) |
| `/guest/events` | Events list |
| `/guest/you` | Guest profile shell |
