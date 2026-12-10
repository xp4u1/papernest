import { db } from "@/db";
import { redirect } from "next/navigation";
import NewReviewForm from "./new-review-form";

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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-bold font-heading text-lg">Rezension schreiben</h1>
        <p className="text-xs text-muted-foreground">
          Zum Buch: {reviewedBook.title}
        </p>
      </div>

      <NewReviewForm bookId={reviewedBook.id} />
    </div>
  );
}
