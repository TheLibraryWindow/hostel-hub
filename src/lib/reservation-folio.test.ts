import { describe, expect, it } from "vitest";
import {
  folioTotalCharge,
  parseFolioFromNotes,
} from "./reservation-folio";

describe("parseFolioFromNotes", () => {
  it("parses balance and paid from PG notes", () => {
    expect(
      parseFolioFromNotes("Balance due €48 · Paid €24"),
    ).toEqual({ expectedBalance: 48, amountPaid: 24 });
  });

  it("handles balance only", () => {
    expect(parseFolioFromNotes("Balance due €72")).toEqual({
      expectedBalance: 72,
      amountPaid: undefined,
    });
  });

  it("returns empty for blank notes", () => {
    expect(parseFolioFromNotes(null)).toEqual({});
  });
});

describe("folioTotalCharge", () => {
  it("sums paid + balance when either is set", () => {
    expect(folioTotalCharge({ amountPaid: 24, expectedBalance: 24 })).toBe(48);
    expect(folioTotalCharge({ expectedBalance: 72 })).toBe(72);
    expect(folioTotalCharge({})).toBeUndefined();
  });
});
