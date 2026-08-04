import { prisma } from "@/lib/db";
import type { Bed, Room } from "@/lib/types";

export async function listRoomsPg(hostelId: string): Promise<Room[]> {
  const rows = await prisma.room.findMany({
    where: { hostelId },
    orderBy: { name: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    hostelId: r.hostelId,
    name: r.name,
    type: r.roomType as Room["type"],
  }));
}

export async function listBedsPg(hostelId: string): Promise<Bed[]> {
  const rooms = await prisma.room.findMany({
    where: { hostelId },
    select: { id: true },
  });
  const roomIds = rooms.map((r) => r.id);
  if (roomIds.length === 0) return [];
  const rows = await prisma.bed.findMany({
    where: { roomId: { in: roomIds } },
    orderBy: { label: "asc" },
  });
  return rows.map((b) => ({
    id: b.id,
    roomId: b.roomId,
    label: b.label,
  }));
}

export async function getInventoryPg(hostelId: string): Promise<{
  rooms: { id: string; name: string }[];
  beds: { id: string; roomId: string; label: string }[];
}> {
  const rooms = await listRoomsPg(hostelId);
  const beds = await listBedsPg(hostelId);
  return {
    rooms: rooms.map((r) => ({ id: r.id, name: r.name })),
    beds: beds.map((b) => ({ id: b.id, roomId: b.roomId, label: b.label })),
  };
}

/** PG beds minus beds occupied by live-db stays. */
export async function listFreeBedsPg(
  hostelId: string,
  occupiedBedIds: Set<string>,
): Promise<
  {
    bedId: string;
    label: string;
    roomId: string;
    roomName: string;
    roomType: Room["type"];
  }[]
> {
  const rooms = await prisma.room.findMany({
    where: { hostelId },
    include: { beds: true },
    orderBy: { name: "asc" },
  });
  const out: {
    bedId: string;
    label: string;
    roomId: string;
    roomName: string;
    roomType: Room["type"];
  }[] = [];
  for (const room of rooms) {
    for (const bed of room.beds) {
      if (occupiedBedIds.has(bed.id)) continue;
      out.push({
        bedId: bed.id,
        label: `${room.name} · ${bed.label}`,
        roomId: room.id,
        roomName: room.name,
        roomType: room.roomType as Room["type"],
      });
    }
  }
  return out;
}
