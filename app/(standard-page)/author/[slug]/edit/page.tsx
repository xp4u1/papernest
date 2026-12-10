import { db } from "@/db";
import { author, editLog } from "@/db/schema";
import {
  authorFieldsFromRow,
  bookEditorReturnHref,
  toAuthorFormValues,
} from "@/lib/author-editor";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { desc, eq } from "drizzle-orm";
import EditLogList from "@/components/edit-log-list";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import AuthorEditorForm from "../../author-editor-form";

/** Edits all metadata of an author. Only community moderators may open this page. */
export default async function EditAuthorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ returnTo?: string | string[] }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/bookshelf");
  }

  const { slug } = await params;
  const { returnTo: returnToParam } = (await searchParams) ?? {};
  const returnTo = Array.isArray(returnToParam)
    ? returnToParam[0]
    : returnToParam;
  const authorId = Number.parseInt(decodeURIComponent(slug).trim(), 10);
  if (!Number.isFinite(authorId)) notFound();

  const row = await db.query.author.findFirst({
    where: eq(author.id, authorId),
  });
  if (!row) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Autor bearbeiten</h1>

      <AuthorEditorForm
        authorId={row.id}
        defaults={toAuthorFormValues(authorFieldsFromRow(row))}
        openlibraryKey={row.openlibraryKey}
        backHref={bookEditorReturnHref(returnTo, row.id)}
      />

      <EditLogList
        entries={(
          await db.query.editLog.findMany({
            where: eq(editLog.authorId, row.id),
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
