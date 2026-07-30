import { redirect } from "next/navigation";

/** Stay essentials now live on House (`/guest`). */
export default function GuestStayRedirectPage() {
  redirect("/guest");
}
