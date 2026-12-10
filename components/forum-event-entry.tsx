import { Card, CardContent } from "@/components/ui/card";
import { formatEventDay } from "@/lib/events";
import { CalendarDays } from "lucide-react";
import Link from "next/link";

/**
 * Compact row for an upcoming event on the forum home page:
 * event icon and title on the left, start date (without time) on the right.
 */
export default function ForumEventEntry({
  postId,
  title,
  startsAt,
}: {
  postId: number;
  title: string;
  startsAt: Date;
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
          <Link
            href={`/forum/event/${postId}`}
            className="truncate font-heading text-base hover:underline"
          >
            {title}
          </Link>
        </div>

        <time
          dateTime={startsAt.toISOString()}
          className="shrink-0 text-sm text-muted-foreground"
        >
          {formatEventDay(startsAt)}
        </time>
      </CardContent>
    </Card>
  );
}
