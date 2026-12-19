import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { formatEventDate } from "@/lib/events";

/** The event fields shown by {@link EventDetails}, as loaded by `getEventDetails`. */
export type EventDetailsData = {
  location: string;
  startsAt: Date;
  authors: { author: { id: number; name: string } }[];
};

/**
 * Event metadata (date, location, featured authors) shown above the event's forum post.
 */
export default function EventDetails({ event }: { event: EventDetailsData }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p className="flex items-center gap-3">
          <CalendarDays className="size-4 text-primary" aria-hidden />
          {formatEventDate(event.startsAt)}
        </p>

        <p className="flex items-center gap-3">
          <MapPin className="size-4 text-primary" aria-hidden />
          {event.location}
        </p>

        {event.authors.length > 0 && (
          <p className="flex items-center gap-3">
            <Users className="size-4 text-primary" aria-hidden />
            {event.authors.map((entry) => entry.author.name).join(", ")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
