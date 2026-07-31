import { redirect } from "next/navigation";

/** Places discovery folded into Out (`/guest/out`). */
export default function GuestExploreRedirectPage() {
  redirect("/guest/out?layer=places");
}
