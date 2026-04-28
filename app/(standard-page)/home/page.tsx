import ActivityCard from "@/components/activity-card";
import ForumEntryCard from "@/components/forum-entry-card";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { getRecentlyActivePosts } from "@/lib/forum";
import { getCoverURL, relativeTimestamp } from "@/lib/utils";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

function HomeSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h1 className="font-bold font-heading text-lg mb-3">{title}</h1>
      {children}
    </section>
  );
}

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    redirect("/login");
  }

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields) =>
      and(eq(fields.userId, session.user.id), eq(fields.status, "reading")),
    with: {
      book: {
        columns: {
          cover: true,
        },
      },
    },
  });

  return (
    <div className="flex gap-15">
      <div className="flex flex-col w-full gap-4">
        <HomeSection title="Aktivität">
          <div className="flex flex-col gap-3">
            <ActivityCard
              bookImage="https://covers.openlibrary.org/b/id/11541266-M.jpg"
              accountName="Paul"
              ago="vor 2 Tagen"
            >
              <p>
                Hat Seiten 21 - 42 von{" "}
                <Link href="/book/test" className="text-primary">
                  The Hole
                </Link>{" "}
                gelesen.
              </p>
            </ActivityCard>

            <ActivityCard
              bookImage="https://covers.openlibrary.org/b/id/11541266-M.jpg"
              accountName="Paul"
              ago="vor 4 Tagen"
            >
              <p>
                Hat Seiten 1 - 21 von{" "}
                <Link href="/book/test" className="text-primary">
                  The Hole
                </Link>{" "}
                gelesen.
              </p>
            </ActivityCard>

            <ActivityCard
              bookImage="https://covers.openlibrary.org/b/id/10193254-M.jpg"
              accountName="Paul"
              ago="vor 5 Tagen"
            >
              <p>
                Hat{" "}
                <Link href="/book/test" className="text-primary">
                  Die drei Sonnen
                </Link>{" "}
                beendet.
              </p>
            </ActivityCard>

            <ActivityCard
              bookImage="https://covers.openlibrary.org/b/id/11541266-M.jpg"
              accountName="Paul"
              ago="vor 10 Tagen"
            >
              <p>
                Will demnächst{" "}
                <Link href="/book/test" className="text-primary">
                  The Hole
                </Link>{" "}
                lesen.
              </p>
            </ActivityCard>
          </div>
        </HomeSection>
      </div>
      <div className="flex flex-col gap-10 max-w-lg min-w-96">
        <HomeSection title="Momentan am Lesen">
          <Card>
            <CardContent>
              <div className="flex flex-row flex-wrap gap-4">
                {bookshelfEntries.length === 0 && (
                  <p>
                    Klicke{" "}
                    <Link className="text-primary" href="/bookshelf">
                      hier
                    </Link>
                    , um Bücher hinzuzufügen.
                  </p>
                )}

                {bookshelfEntries.map((entry) => (
                  <Link key={entry.bookId} href={`/book/${entry.bookId}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getCoverURL(entry.book.cover!, "M")}
                      alt="book cover"
                      className="max-h-32 w-auto"
                    />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </HomeSection>

        <HomeSection title="Aktuelles im Forum">
          <div className="flex flex-col gap-3">
            {(await getRecentlyActivePosts(undefined, 3)).map((post) => (
              <ForumEntryCard
                key={post.id}
                id={post.id}
                title={post.postTitle}
                username={post.username}
                image={post.image!}
                ago={relativeTimestamp(post.createdAt)!}
                actionType="answered"
              />
            ))}
          </div>
        </HomeSection>
      </div>
    </div>
  );
}
