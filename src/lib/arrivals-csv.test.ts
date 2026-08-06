import { describe, expect, it } from "vitest";
import { parseArrivalsCsv, splitCsvLine } from "@/lib/arrivals-csv";

describe("arrivals CSV", () => {
  it("splits quoted commas", () => {
    expect(splitCsvLine('Alex,"Late, flight",CB-1')).toEqual([
      "Alex",
      "Late, flight",
      "CB-1",
    ]);
  });

  it("parses Cloudbeds-style headers and balances", () => {
    const csv = `guest_name,arrival,departure,room_type,booking_ref,balance_due,amount_paid,notes
Alex,2026-08-06,2026-08-09,6-bed mixed,CB-1,72,24,Late flight
Sam,06/08/2026,08/08/2026,4-bed mixed,CB-1,48,,
`;
    const result = parseArrivalsCsv(csv);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]?.guestName).toBe("Alex");
    expect(result.rows[0]?.expectedBalance).toBe(72);
    expect(result.rows[0]?.amountPaid).toBe(24);
    expect(result.rows[0]?.externalId).toBe("CB-1");
    expect(result.rows[1]?.guestName).toBe("Sam");
  });

  it("errors when required columns missing", () => {
    const result = parseArrivalsCsv("foo,bar\n1,2");
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toMatch(/Missing required columns/);
  });
});
