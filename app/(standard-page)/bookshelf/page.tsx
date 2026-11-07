import { db } from "@/db";
import BookTable from "./book-table";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AddBookModal } from "./add-book-modal";
import { readingStatusLabels } from "@/db/schema";
import { redirect } from "next/navigation";

export default async function BookshelfPage({
  searchParams,
}: {
  searchParams: Promise<{ owned?: string }>;
}) {
  const { owned } = await searchParams;
  const onlyOwned = owned === "1";

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    redirect("/login");
  }

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields) =>
      onlyOwned
        ? and(eq(fields.userId, session.user.id), eq(fields.owned, true))
        : eq(fields.userId, session.user.id),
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
        <div className="flex gap-2">
          <Button variant={onlyOwned ? "default" : "outline"} asChild>
            <Link href={onlyOwned ? "/bookshelf" : "/bookshelf?owned=1"}>
              Nur Bücher im Besitz
            </Link>
          </Button>
          <AddBookModal />
        </div>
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
                owned: entry.owned,
              }))}
          />
        </section>
      ))}
    </div>
  );
}
