import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { book, bookshelfEntry, readingStatusLabels } from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import Link from "next/link";

const STATUS_LABELS = Object.fromEntries(
  readingStatusLabels.map((status) => [status.id, status.label]),
);

/**
 * All books with the same series name, in order of their position. For a
 * logged-in user each volume shows its reading status, or that it is not on the shelf.
 */
export default async function SeriesCard({
  series,
  bookId,
  userId,
}: {
  series: string;
  bookId: number;
  userId: string | null;
}) {
  const volumes = await db
    .select({
      id: book.id,
      title: book.title,
      seriesPosition: book.seriesPosition,
      coverSmallUrl: book.coverSmallUrl,
    })
    .from(book)
    .where(eq(book.series, series))
    .orderBy(sql`${book.seriesPosition} asc nulls last`, book.title);

  const shelf = userId
    ? await db
        .select({
          bookId: bookshelfEntry.bookId,
          status: bookshelfEntry.status,
        })
        .from(bookshelfEntry)
        .where(
          and(
            eq(bookshelfEntry.userId, userId),
            inArray(
              bookshelfEntry.bookId,
              volumes.map((volume) => volume.id),
            ),
          ),
        )
    : [];
  const statusByBook = new Map(
    shelf.map((entry) => [entry.bookId, entry.status]),
  );

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <p className="font-heading italic">{series}</p>
        {volumes.map((volume) => {
          const status = statusByBook.get(volume.id);
          return (
            <div key={volume.id} className="flex items-center gap-3">
              <span className="w-10 shrink-0 text-muted-foreground">
                {volume.seriesPosition ?? "–"}
              </span>
              {volume.coverSmallUrl ? (
                <Link href={`/book/${volume.id}`} className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={volume.coverSmallUrl}
                    alt={volume.title}
                    className="h-12 w-auto"
                  />
                </Link>
              ) : (
                <span className="w-8 shrink-0" />
              )}
              <Link
                href={`/book/${volume.id}`}
                className={
                  volume.id === bookId
                    ? "font-bold underline-offset-2 hover:underline"
                    : "underline-offset-2 hover:underline"
                }
              >
                {volume.title}
              </Link>
              {userId && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {status ? STATUS_LABELS[status] : "Nicht im Regal"}
                </span>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
