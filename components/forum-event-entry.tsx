import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, MessageCircle } from "lucide-react";
import Link from "next/link";

/**
 * Compact row for an upcoming event on the forum home page:
 * event icon and title on the left, comment count on the right.
 */
export default function ForumEventEntry({
  postId,
  title,
  commentCount,
}: {
  postId: number;
  title: string;
  commentCount: number;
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

        <div
          className="flex shrink-0 items-center gap-1 text-muted-foreground"
          aria-label={`${commentCount} Kommentare`}
        >
          <MessageCircle className="size-4" aria-hidden />
          <span>{commentCount}</span>
        </div>
      </CardContent>
    </Card>
  );
}
