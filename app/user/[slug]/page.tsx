import PageContainer from "@/app/(standard-page)/layout";
import ProfileBanner from "@/app/user/[slug]/profile-banner";
import ActivityCard from "@/components/activity-card";
import { Card, CardContent } from "@/components/ui/card";
import XpStatsCard from "@/components/xp-stats-card";
import { db } from "@/db";
import { parseActivityPayload } from "@/lib/activity";
import { getCoverURL, relativeTimestamp } from "@/lib/utils";
import { getUserLevel } from "@/lib/xp";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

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
    },
  });
  if (!user) return notFound();

  const levelInfo = await getUserLevel(user.id);

  const bookshelfEntries = await db.query.bookshelfEntry.findMany({
    where: (fields, { eq, and, not }) =>
      and(eq(fields.userId, user.id), not(eq(fields.status, "want_to_read"))),
    with: {
      book: {
        columns: {
          cover: true,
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

  return (
    <div>
      <ProfileBanner name={user.username} profileImage={user.image!} />

      <PageContainer>
        <div className="flex gap-15 justify-between">
          <section className="flex-1 flex flex-col gap-5">
            <h1 className="font-bold font-heading text-lg">
              Aktivitätsverlauf
            </h1>

            <Card>
              <CardContent className="flex justify-center">
                <Image
                  src="/heatmap-placeholder.png"
                  alt="profile banner"
                  width={640}
                  height={102}
                  priority
                />
              </CardContent>
            </Card>

            <h1 className="font-bold font-heading text-lg mt-10">
              Bücherregal
            </h1>

            <Card>
              <CardContent className="flex flex-wrap gap-3">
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
              </CardContent>
            </Card>
          </section>

          <section className="min-w-150 flex flex-col gap-5">
            <h1 className="font-bold font-heading text-lg">Statistik</h1>
            <XpStatsCard
              username={user.username}
              image={user.image}
              levelInfo={levelInfo}
              showProfileButton
            />
            <Card>
              <CardContent className="flex gap-5 justify-around">
                <div className="flex flex-col content-center text-center w-[40%]">
                  <p className="text-primary font-bold text-3xl">
                    {
                      bookshelfEntries.filter(
                        (entry) => entry.status === "completed",
                      ).length
                    }
                  </p>
                  <p className="">Bücher gelesen</p>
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
