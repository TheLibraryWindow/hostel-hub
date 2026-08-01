import { getState, updateState } from "@/data/persist/live-db";
import type { MeetPost, MeetPostKind } from "@/lib/types";

export function listMeetPostsForHostel(hostelId: string): MeetPost[] {
  return getState()
    .meetPosts.filter((p) => p.hostelId === hostelId)
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export function listMeetPostsForStay(stayId: string): MeetPost[] {
  return getState()
    .meetPosts.filter((p) => p.stayId === stayId)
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
  return updateState((state) => {
    const post: MeetPost = {
      id: `meet_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      stayId: input.stayId,
      authorTravellerId: input.authorTravellerId,
      kind: input.kind,
      body: input.body.trim(),
      createdAt: new Date().toISOString(),
    };
    state.meetPosts = [post, ...state.meetPosts];
    return post;
  });
}
