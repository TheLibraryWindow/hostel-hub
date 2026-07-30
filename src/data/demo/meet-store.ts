import { meetPostsSeed } from "@/data/demo/seed";
import type { MeetPost, MeetPostKind } from "@/lib/types";

/** In-memory Meet feed for the demo (resets on server restart). */
let posts: MeetPost[] = [...meetPostsSeed];

export function listMeetPostsForHostel(hostelId: string): MeetPost[] {
  return posts
    .filter((p) => p.hostelId === hostelId)
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export function listMeetPostsForStay(stayId: string): MeetPost[] {
  return posts
    .filter((p) => p.stayId === stayId)
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export function createMeetPost(input: {
  hostelId: string;
  stayId: string;
  authorTravellerId: string;
  kind: MeetPostKind;
  body: string;
}): MeetPost {
  const post: MeetPost = {
    id: `meet_${Date.now().toString(36)}`,
    hostelId: input.hostelId,
    stayId: input.stayId,
    authorTravellerId: input.authorTravellerId,
    kind: input.kind,
    body: input.body.trim(),
    createdAt: new Date().toISOString(),
  };
  posts = [post, ...posts];
  return post;
}
