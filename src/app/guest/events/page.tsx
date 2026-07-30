import { redirect } from "next/navigation";

/** Events folded into Out Happening layer. */
export default function GuestEventsRedirectPage() {
  redirect("/guest/out?layer=happening");
}
