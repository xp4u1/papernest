import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import NewEventForm from "./new-event-form";

/** Event editor for community moderators. Everyone else is sent back to the post editor. */
export default async function NewEventPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/forum/new");
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Event erstellen</h1>

      <NewEventForm />
    </div>
  );
}
