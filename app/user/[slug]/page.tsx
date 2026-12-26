import PageContainer from "@/app/(standard-page)/layout";
import ProfileBanner from "@/app/user/[slug]/profile-banner";
import ActivityCard from "@/components/activity-card";
import ReadingHeatmap from "@/components/reading-heatmap";
import { Card, CardContent } from "@/components/ui/card";
import XpStatsCard from "@/components/xp-stats-card";
import { db } from "@/db";
import { parseActivityPayload } from "@/lib/activity";
import { getUserStreak } from "@/lib/streak";
import { areFriends } from "@/lib/profile-visibility";
import { canViewProfile } from "@/lib/profile-visibility-rules";
import { auth } from "@/lib/auth";
import { relativeTimestamp } from "@/lib/utils";
import { getUserLevel } from "@/lib/xp";
import { RiLockLine } from "@remixicon/react";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

/**
 * Public profile (`/user/[slug]`), where the slug is the username. Shows the
 * reading heatmap, shelf, stats and recent activity. If the viewer may not see
 * the profile (see `canViewProfile`), only a "private" notice is shown. An
 * unknown username gives a 404.
 */
export default async function UserPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const parsedUserId = decodeURIComponent(slug).trim();

  const user = await db.query.user.findFirst({
    where: (fields, { eq }) => eq(fields.username, parsedUserId),
    columns: {
      id: true,
      username: true,
      image: true,
      profileVisibility: true,
    },
  });
  if (!user) return notFound();

  const session = await auth.api.getSession({ headers: await headers() });
  const viewerId = session?.user.id ?? null;
  const isOwner = viewerId === user.id;
  const isFriend =
    !isOwner &&
    viewerId !== null &&
    user.profileVisibility === "friends" &&
    (await areFriends(viewerId, user.id));

  if (
    !canViewProfile({
      visibility: user.profileVisibility,
      isOwner,
      isFriend,
    })
  ) {
    return (
      <div>
        <ProfileBanner name={user.username} profileImage={user.image!} />

        <PageContainer>
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted">
              <RiLockLine className="size-8 text-muted-foreground" />
            </div>
            <h1 className="font-bold font-heading text-lg">
              Dieses Profil ist privat
            </h1>
            <p className="max-w-md text-muted-foreground">
              {user.username} teilt Regal und Lesefortschritt nur mit Freunden.
              Sobald ihr befreundet seid, siehst du hier alles.
            </p>
          </div>
        </PageContainer>
      </div>
    );
  }

  const levelInfo = await getUserLevel(user.id);
  const streak = await getUserStreak(user.id);

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields, { eq, and, not }) =>
      and(eq(fields.userId, user.id), not(eq(fields.status, "want_to_read"))),
    with: {
      book: {
        columns: {
          coverMediumUrl: true,
        },
      },
    },
  });

  const activityEntriesRaw = await db.query.activityEvent.findMany({
    where: (fields, { eq }) => eq(fields.actorUserId, user.id),
    orderBy: (fields, { desc }) => [desc(fields.createdAt)],
    limit: 20,
  });
  const activityEntries = activityEntriesRaw.map((entry) => ({
    ...entry,
    data: parseActivityPayload(entry.payload),
  }));

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const rawPageActivities = await db.query.activityEvent.findMany({
    where: (fields, { eq, and, gte }) =>
      and(
        eq(fields.actorUserId, user.id),
        eq(fields.activityType, "page"),
        gte(fields.createdAt, oneYearAgo),
      ),
    columns: {
      payload: true,
      createdAt: true,
    },
  });

  const pagesPerDay = new Map<string, number>();

  for (const event of rawPageActivities) {
    const p = event.payload as { startPage: number; endPage: number };
    const pages = p.endPage - p.startPage;
    if (pages === 0) continue;

    const d = event.createdAt;
    const dateKey = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;

    pagesPerDay.set(
      dateKey,
      Math.max(0, (pagesPerDay.get(dateKey) ?? 0) + pages),
    );
  }

  const heatmapData = Array.from(pagesPerDay.entries())
    .filter(([, count]) => count > 0)
    .map(([date, count]) => ({ date, count }));

  return (
    <div>
      <ProfileBanner name={user.username} profileImage={user.image!} />

      <PageContainer>
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-15 justify-between">
          <section className="flex-1 min-w-0 flex flex-col gap-5">
            <h1 className="font-bold font-heading text-lg">
              Aktivitätsverlauf
            </h1>

            <Card>
              <CardContent>
                <ReadingHeatmap data={heatmapData} />
              </CardContent>
            </Card>

            <h1 className="font-bold font-heading text-lg mt-10">
              Bücherregal
            </h1>

            <Card>
              <CardContent className="flex flex-wrap gap-3">
                {bookshelfEntries.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Noch keine Bücher im Regal.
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
              </CardContent>
            </Card>
          </section>

          <section className="lg:min-w-150 flex flex-col gap-5">
            <h1 className="font-bold font-heading text-lg">Statistik</h1>
            <XpStatsCard
              username={user.username}
              image={user.image}
              levelInfo={levelInfo}
              streak={streak}
              booksRead={
                bookshelfEntries.filter((entry) => entry.status === "completed")
                  .length
              }
            />
            <Card>
              <CardContent className="flex gap-5 justify-around">
                <div className="flex flex-col content-center text-center w-[40%]">
                  <p className="text-primary font-bold text-3xl">
                    {bookshelfEntries.length}
                  </p>
                  <p className="">Bücher im Regal</p>
                </div>

                <div className="bg-border w-1"></div>

                <div className="flex flex-col content-center text-center w-[40%]">
                  <p className="text-primary font-bold text-3xl">
                    {bookshelfEntries.reduce(
                      (sum, entry) => sum + entry.currentPage,
                      0,
                    )}
                  </p>
                  <p className="">Seiten gelesen</p>
                </div>
              </CardContent>
            </Card>

            <h1 className="font-bold font-heading text-lg mt-10">Aktivität</h1>

            {activityEntries.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Noch keine Aktivität.
              </p>
            )}
            {activityEntries.map((entry) => (
              <ActivityCard
                key={entry.id}
                ago={relativeTimestamp(entry.createdAt)!}
                payload={entry.data}
              />
            ))}
          </section>
        </div>
      </PageContainer>
    </div>
  );
}
