import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db } from "@/db";
import { book, bookshelfEntry } from "@/db/schema";
import { auth } from "@/lib/auth";
import { count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/** Number of books in the "Beliebte Bücher" row. */
const POPULAR_BOOKS_LIMIT = 5;

/** Feature overview shown below the hero, in display order. */
const FEATURES = [
  {
    title: "Bücherregal",
    text: "Bücher hinzufügen, den Lesestatus setzen und den eigenen Fortschritt festhalten.",
  },
  {
    title: "Bewertungen",
    text: "Bücher mit Sternen bewerten und die Rezensionen anderer Leser lesen.",
  },
  {
    title: "Forum",
    text: "Über Bücher diskutieren, Fragen stellen und Beiträge kommentieren.",
  },
  {
    title: "Events",
    text: "Lesungen, Buchmessen und Signierstunden aus der Community entdecken.",
  },
];

/**
 * Landing page (`/`): what Papernest is, a feature overview and the most-read
 * books, with a login button for visitors. Signed-in users go to their feed.
 */
export default async function LandingPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session?.session) {
    redirect("/home");
  }

  const popularBooks = await db
    .select({ id: book.id, title: book.title, cover: book.coverMediumUrl })
    .from(book)
    .leftJoin(bookshelfEntry, eq(bookshelfEntry.bookId, book.id))
    .groupBy(book.id)
    .orderBy(desc(count(bookshelfEntry.id)), desc(book.createdAt))
    .limit(POPULAR_BOOKS_LIMIT);

  return (
    <div>
      <section className="bg-zinc-900 px-28 py-16 text-white">
        <h1 className="font-heading text-5xl font-bold">Papernest</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-300">
          Verwalte dein Bücherregal, bewerte Bücher und diskutiere mit anderen
          Lesern im Forum und auf Events.
        </p>
        <Button asChild className="mt-8 px-4" size="lg">
          <Link href="/login">Jetzt anmelden</Link>
        </Button>
      </section>

      <div className="flex flex-col gap-12 px-28 py-10">
        <section>
          <h2 className="mb-4 font-heading text-lg font-bold">
            Was Papernest bietet
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.text}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-heading text-lg font-bold">
            Beliebte Bücher
          </h2>

          {popularBooks.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Noch keine Bücher in der Bibliothek.
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-6">
              {popularBooks.map((entry) => (
                <Link
                  key={entry.id}
                  href={`/book/${entry.id}`}
                  className="flex flex-col gap-2"
                >
                  {entry.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className="aspect-2/3 w-full rounded-md object-cover"
                      src={entry.cover}
                      alt={entry.title}
                    />
                  ) : (
                    <div className="flex aspect-2/3 w-full items-center justify-center rounded-md bg-zinc-200 p-2 text-center text-sm dark:bg-zinc-800">
                      {entry.title}
                    </div>
                  )}
                  <span className="line-clamp-2 text-sm font-medium">
                    {entry.title}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
