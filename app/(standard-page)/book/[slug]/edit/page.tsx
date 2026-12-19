import { db } from "@/db";
import { author, book, editLog } from "@/db/schema";
import { bookFieldsFromRow, toFormValues } from "@/lib/book-editor";
import { auth } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import EditLogList from "@/components/edit-log-list";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import BookEditorForm from "../../book-editor-form";

/**
 * Loads the author named by the `addAuthor` query parameter, which the author
 * page sets after creating one, so the book form can select it.
 *
 * @returns the author's id and name, or `null` if the parameter is missing or unknown
 */
async function addedAuthorFrom(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(id)) return null;
  return (
    (await db.query.author.findFirst({
      where: eq(author.id, id),
      columns: { id: true, name: true },
    })) ?? null
  );
}

/** Book editor page (`/book/[slug]/edit`). Shows the stored values and the book's edit history. Only logged-in users may open it. */
export default async function EditBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ addAuthor?: string | string[] }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const { slug } = await params;
  const { addAuthor } = (await searchParams) ?? {};
  const addedAuthor = await addedAuthorFrom(addAuthor);
  const bookId = Number.parseInt(decodeURIComponent(slug).trim(), 10);
  if (!Number.isFinite(bookId)) notFound();

  const row = await db.query.book.findFirst({
    where: eq(book.id, bookId),
    with: { authors: { with: { author: true } } },
  });
  if (!row) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Buch bearbeiten</h1>

      <BookEditorForm
        bookId={row.id}
        defaults={toFormValues(bookFieldsFromRow(row))}
        initialAuthors={row.authors.map((link) => ({
          id: link.author.id,
          name: link.author.name,
        }))}
        addedAuthor={addedAuthor}
        openlibrary={{
          workKey: row.openlibraryWorkKey,
          editionKey: row.openlibraryEditionKey,
        }}
      />

      <EditLogList
        entries={(
          await db.query.editLog.findMany({
            where: eq(editLog.bookId, row.id),
            orderBy: desc(editLog.createdAt),
            limit: 50,
            with: { user: { columns: { username: true } } },
          })
        ).map((entry) => ({
          id: entry.id,
          createdAt: entry.createdAt,
          username: entry.user.username,
          changes: entry.changes,
        }))}
      />
    </div>
  );
}
