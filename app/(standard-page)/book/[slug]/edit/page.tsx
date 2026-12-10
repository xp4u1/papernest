import { db } from "@/db";
import { book } from "@/db/schema";
import { bookFieldsFromRow, toFormValues } from "@/lib/book-editor";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import BookEditorForm from "../../book-editor-form";

/** Book editor for community moderators. Shows the stored values of the book. */
export default async function EditBookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/bookshelf");
  }

  const { slug } = await params;
  const bookId = Number.parseInt(decodeURIComponent(slug).trim(), 10);
  if (!Number.isFinite(bookId)) notFound();

  const row = await db.query.book.findFirst({
    where: eq(book.id, bookId),
  });
  if (!row) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Buch bearbeiten</h1>

      <BookEditorForm
        bookId={row.id}
        defaults={toFormValues(bookFieldsFromRow(row))}
      />
    </div>
  );
}
