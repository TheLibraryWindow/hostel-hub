import { describe, expect, it } from "vitest";
import {
  HostelAccessError,
  assertHostelCapability,
  requireMembershipCapability,
} from "@/lib/access";

describe("hostel membership isolation", () => {
  const garden = {
    hostelId: "hst_garden_mad",
    role: "owner" as const,
    status: "active",
  };

  it("allows owner admin on their own hostel", () => {
    const ctx = assertHostelCapability(garden, "hst_garden_mad", "admin");
    expect(ctx.hostelId).toBe("hst_garden_mad");
    expect(ctx.role).toBe("owner");
  });

  it("rejects cross-hostel access even for owner role", () => {
    expect(() =>
      assertHostelCapability(garden, "hst_other_city", "admin"),
    ).toThrow(HostelAccessError);

    try {
      assertHostelCapability(garden, "hst_other_city", "roster");
    } catch (err) {
      expect(err).toBeInstanceOf(HostelAccessError);
      expect((err as HostelAccessError).code).toBe("forbidden");
    }
  });

  it("rejects missing membership", () => {
    expect(() =>
      assertHostelCapability(null, "hst_garden_mad", "checkIn"),
    ).toThrow(/not a staff member/i);
  });

  it("rejects housekeeping from admin capability", () => {
    expect(() =>
      assertHostelCapability(
        { hostelId: "hst_garden_mad", role: "housekeeping", status: "active" },
        "hst_garden_mad",
        "admin",
      ),
    ).toThrow(/cannot perform/i);
  });

  it("rejects suspended membership", () => {
    expect(() =>
      assertHostelCapability(
        { ...garden, status: "suspended" },
        "hst_garden_mad",
        "roster",
      ),
    ).toThrow(/not active/i);
  });

  it("requireMembershipCapability attaches userId", () => {
    const ctx = requireMembershipCapability(
      "user_1",
      garden,
      "hst_garden_mad",
      "invite",
    );
    expect(ctx.userId).toBe("user_1");
  });

  it("requireMembershipCapability rejects empty userId", () => {
    expect(() =>
      requireMembershipCapability("", garden, "hst_garden_mad", "invite"),
    ).toThrow(HostelAccessError);
  });
});
