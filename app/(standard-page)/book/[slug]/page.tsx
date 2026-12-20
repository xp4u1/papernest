import ForumEntryCard from "@/components/forum-entry-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { BookshelfEntry, bookshelfEntry, post } from "@/db/schema";
import { auth } from "@/lib/auth";
import CommunityRatingCard from "@/components/community-rating-card";
import { getBookReviewStats, getUserReviewPostId } from "@/lib/forum";
import { firstParam, hasNextPage, parsePage, takePage } from "@/lib/pagination";
import { relativeTimestamp } from "@/lib/utils";
import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookshelfCard from "./bookshelf-card";
import SeriesCard from "./series-card";

/** Number of forum posts about the book per page ("Mehr Beiträge laden"). */
const PAGE_SIZE = 3;

/**
 * Book page (`/book/[slug]`): cover, authors, description, related forum posts,
 * the viewer's shelf entry, community rating, and bibliographic details.
 * The slug is the book id; an unknown id gives a 404.
 */
export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ page?: string | string[] }>;
}) {
  const { slug } = await params;
  const { page: pageParam } = (await searchParams) ?? {};
  const page = parsePage(firstParam(pageParam));
  const limit = page * PAGE_SIZE;

  const parsedBookId = Number.parseInt(decodeURIComponent(slug).trim(), 10);

  if (!Number.isFinite(parsedBookId)) {
    notFound();
  }

  const book = await db.query.book.findFirst({
    where: (fields, { eq }) => eq(fields.id, parsedBookId),
    with: {
      authors: {
        with: {
          author: true,
        },
      },
    },
  });
  if (!book) return notFound();

  const relatedPostRows = await db.query.post.findMany({
    where: eq(post.bookId, book.id),
    orderBy: desc(post.createdAt),
    limit: limit + 1,
    columns: {
      id: true,
      title: true,
      createdAt: true,
    },
    with: {
      user: {
        columns: {
          username: true,
          image: true,
        },
      },
    },
  });

  const { items: relatedPosts, hasMore } = takePage(relatedPostRows, limit);

  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const bookshelf: BookshelfEntry | undefined = session
    ? await db.query.bookshelfEntry.findFirst({
        where: and(
          eq(bookshelfEntry.bookId, book.id),
          eq(bookshelfEntry.userId, session.user.id),
        ),
      })
    : undefined;

  const canEdit = session !== null;

  const reviewStats = await getBookReviewStats(book.id);

  // A user may review each book only once, so the review button is hidden after that.
  const userReviewPostId = session
    ? await getUserReviewPostId(session.user.id, book.id)
    : null;

  return (
    <div>
      <header className="flex gap-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="rounded-sm shadow-xl"
          src={book.coverMediumUrl ?? undefined}
          alt="cover"
        />

        <div className="flex flex-col gap-5 justify-end">
          <h1 className="font-heading font-bold text-7xl text-zinc-700">
            {book.title}
          </h1>
          <p className="font-heading text-xl italic text-zinc-700">
            {book.authors.map((author) => author.author.name).join(", ")}
          </p>
        </div>
      </header>

      {canEdit && (
        <div className="mt-5 flex justify-end">
          <Button asChild variant="outline" className="px-4">
            <Link href={`/book/${book.id}/edit`}>Buch bearbeiten</Link>
          </Button>
        </div>
      )}

      <div className="flex gap-15">
        <div className="flex-1 flex flex-col gap-5">
          <h1 className="font-bold font-heading text-lg mt-10">
            Zusammenfassung
          </h1>
          <Card className="max-w-200">
            <CardContent>
              <p>{book.description ?? "Keine Beschreibung vorhanden"}</p>
            </CardContent>
          </Card>

          {book.series && (
            <>
              <h1 className="font-bold font-heading text-lg mt-5">Buchreihe</h1>
              <SeriesCard
                series={book.series}
                bookId={book.id}
                userId={session?.user.id ?? null}
              />
            </>
          )}

          <h1 className="font-bold font-heading text-lg mt-5">Community</h1>
          <div className="flex flex-col gap-3">
            {relatedPosts.length > 0 ? (
              relatedPosts.map((entry) => (
                <ForumEntryCard
                  key={entry.id}
                  id={entry.id}
                  title={entry.title}
                  username={entry.user.username}
                  image={entry.user.image ?? ""}
                  ago={relativeTimestamp(entry.createdAt) || ""}
                  actionType="created"
                />
              ))
            ) : (
              <p className="text-muted-foreground">
                Zu diesem Buch gibt es noch keine Diskussionen.
              </p>
            )}
          </div>

          {hasNextPage(page, hasMore) && (
            <div className="flex justify-center mt-2">
              <Button asChild variant="outline" className="px-4">
                <Link href={`?page=${page + 1}`}>Mehr Beiträge laden</Link>
              </Button>
            </div>
          )}

          <div className="flex justify-end gap-3 mt-2">
            <Button
              asChild
              variant={bookshelf ? "default" : "outline"}
              className="px-4"
            >
              <Link href={`/forum/new?book=${book.id}`}>
                Neuen Beitrag erstellen
              </Link>
            </Button>
            {!userReviewPostId && (
              <Button asChild variant="outline" className="px-4">
                <Link href={`/forum/new/review?book=${book.id}`}>
                  Rezension schreiben
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="max-w-120 min-w-80 flex flex-col gap-5">
          <h1 className="font-bold font-heading text-lg mt-10">Bücherregal</h1>
          <BookshelfCard bookId={book.id} bookshelfEntry={bookshelf} />

          <h1 className="font-bold font-heading text-lg mt-10">
            Community-Bewertung
          </h1>
          <CommunityRatingCard rating={reviewStats} />

          <h1 className="font-bold font-heading text-lg mt-10">Details</h1>
          <Card>
            <CardContent className="flex flex-col gap-3">
              {book.publishedDate && (
                <div>
                  <p className="text-muted-foreground">Veröffentlichung</p>
                  <p>{book.publishedDate}</p>
                </div>
              )}

              {book.publishers && (
                <div>
                  <p className="text-muted-foreground">Verlag</p>
                  <p>{book.publishers.join(", ")}</p>
                </div>
              )}

              {book.isbn10 && (
                <div>
                  <p className="text-muted-foreground">ISBN-10</p>
                  <p>{book.isbn10}</p>
                </div>
              )}

              {book.isbn13 && (
                <div>
                  <p className="text-muted-foreground">ISBN-13</p>
                  <p>{book.isbn13}</p>
                </div>
              )}

              {book.pages && (
                <div>
                  <p className="text-muted-foreground">Seitenanzahl</p>
                  <p>{book.pages}</p>
                </div>
              )}

              {book.physicalFormat && (
                <div>
                  <p className="text-muted-foreground">Physisches Format</p>
                  <p>{book.physicalFormat}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <h1 className="font-bold font-heading text-lg mt-10">Themen</h1>
          <Card>
            <CardContent className="flex flex-col gap-3">
              {book.subjectPeople && (
                <div>
                  <p className="text-muted-foreground">Charaktere</p>
                  <p>{book.subjectPeople.join(", ")}</p>
                </div>
              )}

              {book.subjectPlaces && (
                <div>
                  <p className="text-muted-foreground">Orte</p>
                  <p>{book.subjectPlaces.join(", ")}</p>
                </div>
              )}

              {book.subjectTimes && (
                <div>
                  <p className="text-muted-foreground">Zeit</p>
                  <p>{book.subjectTimes.join(", ")}</p>
                </div>
              )}

              {book.subjects && (
                <div>
                  <p className="text-muted-foreground">Schlagwörter</p>
                  <p>{book.subjects.join(", ")}</p>
                </div>
              )}

              {!(
                book.subjectPeople ||
                book.subjectPlaces ||
                book.subjectTimes ||
                book.subjects
              ) && (
                <p>
                  Wir haben leider keine weiteren Informationen über das Buch.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
