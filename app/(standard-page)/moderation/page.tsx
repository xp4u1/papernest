import ModerationActions from "@/components/moderation-actions";
import { db } from "@/db";
import { editLog } from "@/db/schema";
import { auth } from "@/lib/auth";
import { FIELD_LABELS, FieldChanges, formatChangeValue } from "@/lib/changelog";
import { isCommunityMod } from "@/lib/community-mod";
import { revertBlocker } from "@/lib/moderation";
import { desc } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

/** Number of most recent edits shown in the feed. */
const FEED_LIMIT = 100;

/** German labels for the review state of an edit. */
const STATUS_LABELS = {
  pending: "offen",
  approved: "freigegeben",
  reverted: "zurückgesetzt",
} as const;

/**
 * Moderation feed: the latest edits to books and authors, newest first. Each
 * entry can be approved, reverted, or opened in its editor. Community moderators only.
 */
export default async function ModerationPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/home");
  }

  const entries = await db.query.editLog.findMany({
    orderBy: desc(editLog.createdAt),
    limit: FEED_LIMIT,
    with: {
      book: { columns: { id: true, title: true } },
      author: { columns: { id: true, name: true } },
      user: { columns: { username: true } },
    },
  });

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Moderation</h1>
      <p className="text-xs text-muted-foreground">
        Die neuesten Änderungen an Büchern und Autoren.
      </p>

      <ul className="flex flex-col gap-5">
        {entries.map((entry) => {
          const changes = entry.changes as FieldChanges;
          const isBook = entry.bookId !== null;
          const name = isBook ? entry.book?.title : entry.author?.name;
          const editorHref = isBook
            ? `/book/${entry.bookId}/edit`
            : `/author/${entry.authorId}/edit`;
          const blocker = revertBlocker(entry);

          return (
            <li
              key={entry.id}
              className="flex flex-col gap-3 border bg-white p-4"
            >
              <div className="flex items-start justify-between gap-5">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    {entry.createdAt.toLocaleString("de-DE")} ·{" "}
                    {entry.user.username} · {isBook ? "Buch" : "Autor"} ·{" "}
                    {entry.kind === "create" ? "angelegt" : "geändert"} ·{" "}
                    {STATUS_LABELS[entry.status]}
                  </span>
                  <Link
                    href={editorHref}
                    className="text-sm text-foreground underline"
                  >
                    {name ?? "(gelöscht)"}
                  </Link>
                </div>
                <Link href={editorHref} className="text-xs underline">
                  Zum Editor
                </Link>
              </div>

              <ul className="flex flex-col gap-0.5">
                {Object.entries(changes).map(([field, change]) => (
                  <li key={field} className="text-xs text-foreground">
                    <span className="font-medium">
                      {FIELD_LABELS[field] ?? field}:
                    </span>{" "}
                    {formatChangeValue(change.from)} →{" "}
                    {formatChangeValue(change.to)}
                  </li>
                ))}
              </ul>

              <div className="flex justify-end">
                <ModerationActions
                  editId={entry.id}
                  canApprove={entry.status === "pending"}
                  canRevert={blocker === null}
                />
              </div>
            </li>
          );
        })}
        {entries.length === 0 && (
          <li className="text-xs text-muted-foreground">
            Noch keine Änderungen.
          </li>
        )}
      </ul>
    </div>
  );
}
