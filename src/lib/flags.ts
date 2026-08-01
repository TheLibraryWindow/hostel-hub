/**
 * Feature flags for dual-run: live-db demo + Postgres tenancy.
 */

export function useLiveDb(): boolean {
  const raw = process.env.USE_LIVE_DB;
  if (raw === undefined || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function isPostgresTenancyEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}
