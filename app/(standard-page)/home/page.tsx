import ActivityCard from "@/components/activity-card";
import ForumEntryCard from "@/components/forum-entry-card";
import { Card, CardContent } from "@/components/ui/card";
import { getRecentlyActivePosts } from "@/lib/forum";
import { relativeTimestamp } from "@/lib/utils";
import Link from "next/link";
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

function BookDummy() {
  return <div className="w-20 h-28 bg-zinc-100 dark:bg-zinc-950" />;
}

export default async function Home() {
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
      <div className="flex flex-col gap-10 max-w-lg">
        <HomeSection title="Momentan am Lesen">
          <Card>
            <CardContent>
              <div className="flex flex-row flex-wrap gap-4">
                {Array.from({ length: 7 }, (_, i) => (
                  <BookDummy key={i} />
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
