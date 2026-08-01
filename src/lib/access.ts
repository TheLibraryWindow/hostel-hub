import type { StaffRole as PrismaStaffRole } from "@prisma/client";
import {
  hasStaffCapability,
  type StaffCapability,
  type StaffRole,
} from "@/lib/staff-roles";

export type HostelAccessContext = {
  userId: string;
  hostelId: string;
  role: StaffRole;
};

export class HostelAccessError extends Error {
  readonly code: "unauthenticated" | "forbidden" | "not_member";

  constructor(
    code: HostelAccessError["code"],
    message: string,
  ) {
    super(message);
    this.name = "HostelAccessError";
    this.code = code;
  }
}

export function toAppStaffRole(role: PrismaStaffRole): StaffRole {
  return role;
}

/**
 * Pure authorization check — used by requireHostelAccess and unit tests.
 * Never grants access across hostels: membership.hostelId must equal requested hostelId.
 */
export function assertHostelCapability(
  membership: { hostelId: string; role: StaffRole; status: string } | null,
  requestedHostelId: string,
  capability: StaffCapability,
): HostelAccessContext {
  if (!membership) {
    throw new HostelAccessError(
      "not_member",
      "You are not a staff member of this hostel.",
    );
  }
  if (membership.status !== "active") {
    throw new HostelAccessError(
      "forbidden",
      "This staff membership is not active.",
    );
  }
  if (membership.hostelId !== requestedHostelId) {
    throw new HostelAccessError(
      "forbidden",
      "Cross-hostel access is not allowed.",
    );
  }
  if (!hasStaffCapability(membership.role, capability)) {
    throw new HostelAccessError(
      "forbidden",
      "Your staff role cannot perform this action.",
    );
  }
  return {
    userId: "",
    hostelId: membership.hostelId,
    role: membership.role,
  };
}

/**
 * Ensure a user's membership for hostelId includes the given capability.
 * Callers must pass the membership row already scoped by userId + hostelId from the DB.
 */
export function requireMembershipCapability(
  userId: string,
  membership: {
    hostelId: string;
    role: StaffRole | PrismaStaffRole;
    status: string;
  } | null,
  requestedHostelId: string,
  capability: StaffCapability,
): HostelAccessContext {
  if (!userId) {
    throw new HostelAccessError("unauthenticated", "Sign in required.");
  }
  const ctx = assertHostelCapability(
    membership
      ? {
          hostelId: membership.hostelId,
          role: membership.role as StaffRole,
          status: membership.status,
        }
      : null,
    requestedHostelId,
    capability,
  );
  return { ...ctx, userId };
}
