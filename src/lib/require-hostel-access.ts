import { auth } from "@/auth";
import {
  HostelAccessError,
  requireMembershipCapability,
  type HostelAccessContext,
} from "@/lib/access";
import { prisma } from "@/lib/db";
import type { StaffCapability } from "@/lib/staff-roles";

/**
 * Server-side gate: Auth.js session + StaffMembership + capability.
 * Throws HostelAccessError on failure (callers map to redirects / form errors).
 */
export async function requireHostelAccess(
  hostelId: string,
  capability: StaffCapability,
): Promise<HostelAccessContext> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    throw new HostelAccessError("unauthenticated", "Sign in required.");
  }

  const membership = await prisma.staffMembership.findUnique({
    where: {
      userId_hostelId: { userId, hostelId },
    },
  });

  return requireMembershipCapability(
    userId,
    membership,
    hostelId,
    capability,
  );
}
