import { redirect } from "next/navigation";

/** Meet folds into You for now — keeps mobile nav uncrowded. */
export default function GuestMeetRedirect() {
  redirect("/guest/you");
}
