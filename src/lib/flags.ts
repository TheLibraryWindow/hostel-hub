/**
 * Feature flags for dual-run: live-db demo + Postgres tenancy.
 */

export function useLiveDb(): boolean {
  const raw = process.env.USE_LIVE_DB;
  if (raw === undefined || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

/**
 * Arrivals bookings store.
 * - `ARRIVALS_STORE=live` → JSON live-db (fast local demos; skips remote Neon)
 * - otherwise Postgres when DATABASE_URL is set
 */
export function preferLiveArrivals(): boolean {
  const raw = process.env.ARRIVALS_STORE?.trim().toLowerCase();
  return raw === "live" || raw === "json";
}

export function isPostgresTenancyEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function usePostgresArrivals(): boolean {
  return isPostgresTenancyEnabled() && !preferLiveArrivals();
}

/** Stay / PIN / traveller CRM — Postgres when DATABASE_URL is set. */
export function usePostgresStays(): boolean {
  return isPostgresTenancyEnabled();
}
