import ActivityCard from "@/components/activity-card";
import ForumEntryCard from "@/components/forum-entry-card";
import { Card, CardContent } from "@/components/ui/card";
import XpStatsCard from "@/components/xp-stats-card";
import { db } from "@/db";
import { parseActivityPayload } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { getRecentlyActivePosts } from "@/lib/forum";
import { getUserStreak } from "@/lib/streak";
import { relativeTimestamp } from "@/lib/utils";
import { getUserLevel } from "@/lib/xp";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

/** A titled block on the home page. */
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

/**
 * Logged-in start page (`/home`): the activity feed of the user and their
 * friends, the user's stats and books in progress, and recent forum posts.
 * Signed-out visitors are sent to `/login`.
 */
export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    redirect("/login");
  }

  const levelInfo = await getUserLevel(session.user.id);
  const streak = await getUserStreak(session.user.id);

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields, { and, eq }) =>
      and(eq(fields.userId, session.user.id), eq(fields.status, "reading")),
    with: {
      book: {
        columns: {
          coverMediumUrl: true,
        },
      },
    },
  });

  const completedBookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields, { and, eq }) =>
      and(eq(fields.userId, session.user.id), eq(fields.status, "completed")),
    columns: {
      bookId: true,
    },
  });

  const friendships = await db.query.friendship.findMany({
    where: (fields, { and, eq, or }) =>
      and(
        eq(fields.status, "accepted"),
        or(
          eq(fields.requesterId, session.user.id),
          eq(fields.addresseeId, session.user.id),
        ),
      ),
  });
  const friendIds = friendships.map((friendship) =>
    friendship.requesterId === session.user.id
      ? friendship.addresseeId
      : friendship.requesterId,
  );

  const activityEntriesRaw = await db.query.activityEvent.findMany({
    where: (fields, { inArray }) =>
      inArray(fields.actorUserId, [session.user.id, ...friendIds]),
    orderBy: (fields, { desc }) => [desc(fields.createdAt)],
    limit: 20,
  });
  const activityEntries = activityEntriesRaw.map((entry) => ({
    ...entry,
    data: parseActivityPayload(entry.payload),
  }));

  const recentPosts = await getRecentlyActivePosts(undefined, 3);

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-15">
      <div className="flex flex-col w-full gap-4 order-last lg:order-0">
        <HomeSection title="Aktivität">
          <div className="flex flex-col gap-3 mb-20">
            {activityEntries.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Noch keine Aktivität.
              </p>
            )}
            {activityEntries.map((entry) => (
              <ActivityCard
                key={entry.id}
                payload={entry.data}
                ago={relativeTimestamp(entry.createdAt)!}
              />
            ))}
          </div>
        </HomeSection>
      </div>
      <div className="flex flex-col gap-10 lg:min-w-150">
        <HomeSection title="Deine Stats">
          <XpStatsCard
            username={session.user.username}
            image={session.user.image}
            levelInfo={levelInfo}
            streak={streak}
            booksRead={completedBookshelfEntries.length}
            showProfileButton
          />
        </HomeSection>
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
                      src={entry.book.coverMediumUrl ?? undefined}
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
            {recentPosts.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Noch keine Diskussionen.
              </p>
            )}
            {recentPosts.map((post) => (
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
