import { db } from "@/db";
import { auth } from "@/lib/auth";
import { getUserReviewPostId } from "@/lib/forum";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ReviewForm from "@/components/review-form";
import { createReview } from "./actions";

/**
 * Review editor for one book, opened from the book page via `?book=<id>`.
 * Without a valid book the visitor is sent to the normal post editor.
 */
export default async function NewReviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ book?: string | string[] }>;
}) {
  const { book } = (await searchParams) ?? {};
  const bookIdValue = Array.isArray(book) ? book[0] : book;
  const bookId = Number.parseInt(bookIdValue ?? "", 10);

  if (!Number.isFinite(bookId)) {
    redirect("/forum/new");
  }

  const reviewedBook = await db.query.book.findFirst({
    where: (fields, { eq }) => eq(fields.id, bookId),
    columns: { id: true, title: true },
  });

  if (!reviewedBook) {
    redirect("/forum/new");
  }

  // One review per user and book: send the visitor to their existing review instead.
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) {
    const existingPostId = await getUserReviewPostId(
      session.user.id,
      reviewedBook.id,
    );
    if (existingPostId) {
      redirect(`/forum/review/${existingPostId}`);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-bold font-heading text-lg">Rezension schreiben</h1>
        <p className="text-xs text-muted-foreground">
          Zum Buch: {reviewedBook.title}
        </p>
      </div>

      <ReviewForm
        action={createReview}
        submitLabel="Rezension veröffentlichen"
        bookId={reviewedBook.id}
      />
    </div>
  );
}
