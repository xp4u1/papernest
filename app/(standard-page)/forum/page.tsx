import ForumEntryCard from "@/components/forum-entry-card";
import ForumEventEntry from "@/components/forum-event-entry";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import {
  getNewlyCreatedPosts,
  getRecentlyActivePosts,
  getUpcomingEvents,
} from "@/lib/forum";
import { firstParam, hasNextPage, parsePage, takePage } from "@/lib/pagination";
import { postTextFilter, sanitizeQuery } from "@/lib/search";
import { relativeTimestamp } from "@/lib/utils";
import { Search } from "lucide-react";
import Link from "next/link";
import { headers } from "next/headers";

/** Posts per section and page on the forum overview. */
const PAGE_SIZE = 4;
/** Number of upcoming events shown above the discussions. */
const UPCOMING_EVENTS_LIMIT = 5;

/**
 * Forum overview (`/forum`): upcoming events, discussions by latest activity,
 * and newly opened discussions. The `q` parameter filters posts by title or
 * content; `page` pages through both lists. Community moderators also see the
 * "Event erstellen" button.
 */
export default async function ForumPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string | string[]; q?: string | string[] }>;
}) {
  const { page: pageParam, q: qParam } = (await searchParams) ?? {};
  const searchQuery = sanitizeQuery(firstParam(qParam) ?? "");
  const page = parsePage(firstParam(pageParam));
  const limit = page * PAGE_SIZE;
  const titleOrContentFilter = searchQuery
    ? postTextFilter(searchQuery)
    : undefined;

  const session = await auth.api.getSession({ headers: await headers() });
  const canCreateEvent = session
    ? await isCommunityMod(session.user.id)
    : false;

  const upcomingEvents = await getUpcomingEvents(UPCOMING_EVENTS_LIMIT);

  const recentlyActiveRows = await getRecentlyActivePosts(
    titleOrContentFilter,
    limit + 1,
  );

  const newlyCreatedRows = await getNewlyCreatedPosts(
    titleOrContentFilter,
    limit + 1,
  );

  const recentlyActiveResult = takePage(recentlyActiveRows, limit);
  const newlyCreatedResult = takePage(newlyCreatedRows, limit);
  const recentlyActive = recentlyActiveResult.items;
  const newlyCreated = newlyCreatedResult.items;
  const hasMore = recentlyActiveResult.hasMore || newlyCreatedResult.hasMore;

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-15">
      <div className="w-full lg:w-64 flex flex-col gap-5">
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
                  startsAt={entry.startsAt}
                />
              ))}
            </div>
          </>
        )}

        <h1 className="font-bold font-heading text-lg">
          Zuletzt aktive Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          {recentlyActive.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Noch keine Diskussionen.
            </p>
          )}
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
          {newlyCreated.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Noch keine Diskussionen.
            </p>
          )}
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

        {hasNextPage(page, hasMore) && (
          <div className="flex justify-center mt-2">
            <Button asChild variant="outline" className="px-4">
              <Link
                href={`/forum?page=${page + 1}${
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
