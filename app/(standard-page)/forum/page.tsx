import ForumEntryCard from "@/components/forum-entry-card";
import ForumEventEntry from "@/components/forum-event-entry";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { db } from "@/db";
import { post } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { getRecentlyActivePosts, getUpcomingEvents } from "@/lib/forum";
import { relativeTimestamp } from "@/lib/utils";
import { desc, ilike, or } from "drizzle-orm";
import { Search } from "lucide-react";
import Link from "next/link";
import { headers } from "next/headers";

const DEFAULT_LIMIT = 4;
const LOAD_MORE_STEP = 4;
const UPCOMING_EVENTS_LIMIT = 5;

export default async function ForumPage({
  searchParams,
}: {
  searchParams?: Promise<{ limit?: string | string[]; q?: string | string[] }>;
}) {
  const { limit: limitParam, q: qParam } = (await searchParams) ?? {};
  const requestedLimit = Array.isArray(limitParam) ? limitParam[0] : limitParam;
  const requestedQuery = Array.isArray(qParam) ? qParam[0] : qParam;
  const searchQuery = requestedQuery?.trim() ?? "";
  const parsedLimit = Number.parseInt(requestedLimit ?? "", 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? parsedLimit
      : DEFAULT_LIMIT;
  const titleOrContentFilter = searchQuery
    ? or(
        ilike(post.title, `%${searchQuery}%`),
        ilike(post.content, `%${searchQuery}%`),
      )
    : undefined;

  const session = await auth.api.getSession({ headers: await headers() });
  const canCreateEvent = session
    ? await isCommunityMod(session.user.id)
    : false;

  const upcomingEvents = await getUpcomingEvents(UPCOMING_EVENTS_LIMIT);

  const recentlyActive = await getRecentlyActivePosts(
    titleOrContentFilter,
    limit,
  );

  const newlyCreated = await db.query.post.findMany({
    orderBy: desc(post.createdAt),
    limit,
    where: titleOrContentFilter,
    columns: {
      id: true,
      title: true,
      createdAt: true,
    },
    with: {
      user: {
        columns: {
          username: true,
          image: true,
        },
      },
    },
  });

  return (
    <div className="flex gap-15">
      <div className="w-64 flex flex-col gap-5">
        <Button asChild color="primary" className="p-5">
          <Link href="/forum/new">Beitrag erstellen</Link>
        </Button>

        {canCreateEvent && (
          <Button asChild variant="outline" className="p-5">
            <Link href="/forum/new/event">Event erstellen</Link>
          </Button>
        )}

        <form action="/forum" method="get">
          <InputGroup className="bg-background">
            <InputGroupInput
              name="q"
              defaultValue={searchQuery}
              placeholder="Nach Beiträgen suchen"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                type="submit"
                aria-label="Suchen"
              >
                <Search />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </div>

      <div className="flex-1 flex flex-col gap-5">
        {upcomingEvents.length > 0 && (
          <>
            <h1 className="font-bold font-heading text-lg">
              Anstehende Events
            </h1>

            <div className="flex flex-col gap-3">
              {upcomingEvents.map((entry) => (
                <ForumEventEntry
                  key={entry.postId}
                  postId={entry.postId}
                  title={entry.title}
                  commentCount={entry.commentCount}
                />
              ))}
            </div>
          </>
        )}

        <h1 className="font-bold font-heading text-lg">
          Zuletzt aktive Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          {recentlyActive.map((entry) => (
            <ForumEntryCard
              key={entry.id}
              id={entry.id}
              title={entry.postTitle}
              username={entry.username}
              image={entry.image!}
              ago={relativeTimestamp(entry.createdAt) || ""}
              actionType="answered"
            />
          ))}
        </div>

        <h1 className="font-bold font-heading text-lg mt-5">
          Neu eröffnete Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          {newlyCreated.map((entry) => (
            <ForumEntryCard
              key={entry.id}
              id={entry.id}
              title={entry.title}
              username={entry.user.username}
              image={entry.user.image!}
              ago={relativeTimestamp(entry.createdAt) || ""}
              actionType="created"
            />
          ))}
        </div>

        {(recentlyActive.length === limit || newlyCreated.length === limit) && (
          <div className="flex justify-center mt-2">
            <Button asChild variant="outline" className="px-4">
              <Link
                href={`/forum?limit=${limit + LOAD_MORE_STEP}${
                  searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""
                }`}
              >
                Mehr Beiträge laden
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
