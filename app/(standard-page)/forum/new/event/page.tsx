import EventAuthorPicker from "@/components/event-author-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import Form from "next/form";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createEvent } from "./actions";

/** Event editor for community moderators. Everyone else is sent back to the post editor. */
export default async function NewEventPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/forum/new");
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Event erstellen</h1>

      <Form action={createEvent} className="flex flex-col gap-5">
        <Input name="title" placeholder="Titel" className="bg-background" />

        <Textarea
          rows={6}
          name="content"
          placeholder="Beschreibung"
          className="bg-background"
        ></Textarea>

        <div className="grid gap-5 md:grid-cols-2">
          <label className="flex flex-col gap-2 text-xs text-muted-foreground">
            Datum und Uhrzeit
            <Input
              type="datetime-local"
              name="startsAt"
              className="bg-background text-foreground"
            />
          </label>

          <label className="flex flex-col gap-2 text-xs text-muted-foreground">
            Ort
            <Input
              name="location"
              placeholder="z. B. Frankfurter Buchmesse, Halle 4.1"
              className="bg-background text-foreground"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Autoren</span>
          <EventAuthorPicker />
        </div>

        <div className="flex w-full justify-end">
          <Button color="primary">Event veröffentlichen</Button>
        </div>
      </Form>
    </div>
  );
}
