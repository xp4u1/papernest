import { db } from "@/db";
import BookTable from "./book-table";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { AddBookModal } from "./add-book-modal";
import { readingStatusLabels } from "@/db/schema";
import { redirect } from "next/navigation";

/**
 * The logged-in user's bookshelf (`/bookshelf`), with one table per reading
 * status. Each book carries its current page and, if reviewed, its rating.
 * Signed-out visitors are sent to `/login`.
 */
export default async function BookshelfPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    redirect("/login");
  }

  const userReviews = await db.query.review.findMany({
    where: (fields) => eq(fields.userId, session.user.id),
    columns: { bookId: true, rating: true },
    with: { post: { columns: { id: true } } },
  });
  const reviewByBookId = new Map(
    userReviews.map((entry) => [
      entry.bookId,
      { rating: entry.rating, postId: entry.post.id },
    ]),
  );

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields) => eq(fields.userId, session.user.id),
    with: {
      book: {
        with: {
          authors: {
            with: {
              author: true,
            },
          },
        },
      },
    },
  });

  return (
    <div className="flex flex-col gap-15">
      {/* todo: toggleable bookshelf view using the book covers */}

      <div className="flex items-center justify-between">
        <h1 className="font-bold font-heading text-2xl">Mein Bücherregal</h1>
        <AddBookModal />
      </div>

      {readingStatusLabels.map((status) => (
        <section key={status.id} className="flex flex-col">
          <h1 className="font-bold font-heading text-lg mb-3">
            {status.label}
          </h1>

          <BookTable
            books={bookshelfEntries
              .filter((entry) => entry.status === status.id)
              .map((entry) => ({
                ...entry.book,
                entryId: entry.id,
                currentPage: entry.currentPage,
                review: reviewByBookId.get(entry.bookId) ?? null,
              }))}
          />
        </section>
      ))}
    </div>
  );
}
