/** Garden Hostel — fixed sales-pitch stage. */
export const SALES_DEMO_HOSTEL_ID = "hst_garden_mad";
export const SALES_DEMO_HOSTEL_CODE = "GARDEN-MAD";
export const SALES_DEMO_EXTERNAL_PREFIX = "sales_demo_";

export function makeSalesDemoTripToken(): string {
  return `trip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function makeSalesDemoExternalId(): string {
  return `${SALES_DEMO_EXTERNAL_PREFIX}${Date.now().toString(36)}`;
}

export function isSalesDemoExternalId(externalId: string | null | undefined) {
  return Boolean(externalId?.startsWith(SALES_DEMO_EXTERNAL_PREFIX));
}

export function guestTripPath(token: string) {
  return `/guest/trip/${encodeURIComponent(token)}`;
}
