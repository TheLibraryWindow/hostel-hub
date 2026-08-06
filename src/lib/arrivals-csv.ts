/**
 * Parse Cloudbeds-style / generic hostel booking CSV into arrival rows.
 * Header names are matched case-insensitively with common aliases.
 */

export type ArrivalsCsvRow = {
  guestName: string;
  guestCount: number;
  arrivalAt: string;
  departureAt: string;
  roomTypeLabel: string;
  externalId: string | null;
  guestEmail?: string;
  notes?: string;
  expectedBalance?: number;
  amountPaid?: number;
  line: number;
};

export type ArrivalsCsvParseResult = {
  rows: ArrivalsCsvRow[];
  errors: string[];
};

const NAME_ALIASES = [
  "guest_name",
  "guest name",
  "name",
  "guest",
  "first_name",
  "first name",
  "primary guest",
];
const ARRIVAL_ALIASES = [
  "arrival",
  "arrival_date",
  "arrival date",
  "check_in",
  "check-in",
  "check in",
  "start_date",
  "start date",
];
const DEPARTURE_ALIASES = [
  "departure",
  "departure_date",
  "departure date",
  "check_out",
  "check-out",
  "check out",
  "end_date",
  "end date",
];
const ROOM_ALIASES = [
  "room_type",
  "room type",
  "room",
  "accommodation",
  "room_name",
  "room name",
];
const REF_ALIASES = [
  "booking_ref",
  "booking ref",
  "confirmation",
  "confirmation_number",
  "confirmation number",
  "reservation_id",
  "reservation id",
  "external_id",
  "external id",
  "ref",
];
const EMAIL_ALIASES = ["email", "guest_email", "guest email", "e-mail"];
const COUNT_ALIASES = [
  "guests",
  "guest_count",
  "guest count",
  "adults",
  "pax",
  "occupancy",
];
const BALANCE_ALIASES = [
  "balance",
  "balance_due",
  "balance due",
  "amount_due",
  "amount due",
  "due",
  "outstanding",
];
const PAID_ALIASES = [
  "paid",
  "amount_paid",
  "amount paid",
  "deposit",
  "prepaid",
];
const NOTES_ALIASES = [
  "notes",
  "note",
  "special_requests",
  "special requests",
  "comments",
];

function normalizeHeader(h: string): string {
  return h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function findColumn(
  headers: string[],
  aliases: string[],
): number {
  const normalized = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const idx = normalized.indexOf(normalizeHeader(alias));
    if (idx >= 0) return idx;
  }
  return -1;
}

/** Minimal RFC4180-ish CSV split (handles quoted commas). */
export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

function parseMoney(raw: string): number | undefined {
  const cleaned = raw.replace(/[€$£,\s]/g, "").trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined;
}

function parseDateCell(raw: string, hour: number): string | null {
  const t = raw.trim();
  if (!t) return null;
  // YYYY-MM-DD or YYYY/MM/DD
  const isoish = t.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (isoish) {
    const y = Number(isoish[1]);
    const m = Number(isoish[2]);
    const d = Number(isoish[3]);
    const dt = new Date(y, m - 1, d, hour, 0, 0, 0);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toISOString();
  }
  // DD/MM/YYYY or DD-MM-YYYY (European hostel exports)
  const eu = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (eu) {
    const d = Number(eu[1]);
    const m = Number(eu[2]);
    const y = Number(eu[3]);
    const dt = new Date(y, m - 1, d, hour, 0, 0, 0);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toISOString();
  }
  const fallback = new Date(t);
  if (Number.isNaN(fallback.getTime())) return null;
  fallback.setHours(hour, 0, 0, 0);
  return fallback.toISOString();
}

export function parseArrivalsCsv(text: string): ArrivalsCsvParseResult {
  const errors: string[] = [];
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      errors: ["CSV needs a header row and at least one booking row."],
    };
  }

  const headers = splitCsvLine(lines[0]!);
  const nameIdx = findColumn(headers, NAME_ALIASES);
  const arrivalIdx = findColumn(headers, ARRIVAL_ALIASES);
  const departureIdx = findColumn(headers, DEPARTURE_ALIASES);
  const roomIdx = findColumn(headers, ROOM_ALIASES);
  const refIdx = findColumn(headers, REF_ALIASES);
  const emailIdx = findColumn(headers, EMAIL_ALIASES);
  const countIdx = findColumn(headers, COUNT_ALIASES);
  const balanceIdx = findColumn(headers, BALANCE_ALIASES);
  const paidIdx = findColumn(headers, PAID_ALIASES);
  const notesIdx = findColumn(headers, NOTES_ALIASES);

  if (nameIdx < 0 || arrivalIdx < 0 || departureIdx < 0) {
    return {
      rows: [],
      errors: [
        "Missing required columns. Need guest name, arrival, and departure (Cloudbeds-style headers work).",
      ],
    };
  }

  const rows: ArrivalsCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const lineNo = i + 1;
    const cells = splitCsvLine(lines[i]!);
    const guestName = (cells[nameIdx] ?? "").trim();
    if (!guestName) {
      errors.push(`Line ${lineNo}: missing guest name — skipped.`);
      continue;
    }
    const arrivalAt = parseDateCell(cells[arrivalIdx] ?? "", 15);
    const departureAt = parseDateCell(cells[departureIdx] ?? "", 11);
    if (!arrivalAt || !departureAt) {
      errors.push(`Line ${lineNo} (${guestName}): bad dates — skipped.`);
      continue;
    }
    if (new Date(departureAt) <= new Date(arrivalAt)) {
      errors.push(
        `Line ${lineNo} (${guestName}): departure must be after arrival — skipped.`,
      );
      continue;
    }

    const countRaw =
      countIdx >= 0 ? Number((cells[countIdx] ?? "1").trim()) : 1;
    const guestCount =
      Number.isFinite(countRaw) && countRaw > 0
        ? Math.min(Math.floor(countRaw), 12)
        : 1;

    const externalId =
      refIdx >= 0 ? (cells[refIdx] ?? "").trim() || null : null;
    const roomTypeLabel =
      roomIdx >= 0
        ? (cells[roomIdx] ?? "").trim() || "Any bed"
        : "Any bed";
    const guestEmail =
      emailIdx >= 0
        ? (cells[emailIdx] ?? "").trim() || undefined
        : undefined;
    const notes =
      notesIdx >= 0
        ? (cells[notesIdx] ?? "").trim() || undefined
        : undefined;
    const expectedBalance =
      balanceIdx >= 0 ? parseMoney(cells[balanceIdx] ?? "") : undefined;
    const amountPaid =
      paidIdx >= 0 ? parseMoney(cells[paidIdx] ?? "") : undefined;

    rows.push({
      guestName,
      guestCount,
      arrivalAt,
      departureAt,
      roomTypeLabel,
      externalId,
      guestEmail,
      notes,
      expectedBalance,
      amountPaid,
      line: lineNo,
    });
  }

  return { rows, errors };
}
