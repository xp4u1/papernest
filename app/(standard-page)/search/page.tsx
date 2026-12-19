import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ForumEntryCard from "@/components/forum-entry-card";
import { globalSearch, sanitizeQuery } from "@/lib/search";
import { firstParam, hasNextPage, parsePage } from "@/lib/pagination";
import { relativeTimestamp } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";

/**
 * Global search (`/search?q=…&page=…`) across books, users and forum posts.
 * Shows a hint instead of results when the query is empty.
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const { q, page: pageParam } = (await searchParams) ?? {};
  const query = sanitizeQuery(firstParam(q) ?? "");
  const page = parsePage(firstParam(pageParam));

  if (!query) {
    return <p className="text-muted-foreground">Gib einen Suchbegriff ein.</p>;
  }

  const { books, users, posts } = await globalSearch(query, page);
  const heading = (
    <h1 className="font-bold font-heading text-lg">
      Suchergebnisse für {'"'}
      {query}
      {'"'}
    </h1>
  );

  if (!books.items.length && !users.items.length && !posts.items.length) {
    return (
      <div>
        {heading}
        <p className="text-muted-foreground">Keine Ergebnisse gefunden.</p>
      </div>
    );
  }

  const hasMore = books.hasMore || users.hasMore || posts.hasMore;

  return (
    <div className="flex flex-col gap-8">
      {heading}

      {books.items.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Bücher</h2>
          <div className="flex flex-col gap-3">
            {books.items.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="flex gap-4 items-center">
                  {entry.coverSmallUrl && (
                    <Image
                      src={entry.coverSmallUrl}
                      alt={entry.title}
                      width={40}
                      height={56}
                      className="object-cover rounded"
                    />
                  )}
                  <div>
                    <Link href={"/book/" + entry.id}>
                      <h3 className="font-heading text-lg">{entry.title}</h3>
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {entry.authors.map((ba) => ba.author.name).join(", ")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {users.items.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Nutzer</h2>
          <div className="flex flex-col gap-3">
            {users.items.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="flex items-center gap-3">
                  <Avatar size="sm">
                    <AvatarFallback>
                      {entry.username.at(0)?.toUpperCase()}
                    </AvatarFallback>
                    <AvatarImage src={entry.image ?? undefined} />
                  </Avatar>
                  <Link
                    href={"/user/" + entry.username}
                    className="font-bold text-primary"
                  >
                    {entry.username}
                  </Link>
                  {entry.name !== entry.username && (
                    <span className="text-sm text-muted-foreground">
                      {entry.name}
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {posts.items.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">
            Forumsbeiträge
          </h2>
          <div className="flex flex-col gap-3">
            {posts.items.map((entry) => (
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
        </section>
      )}

      {hasNextPage(page, hasMore) && (
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link
              href={`/search?q=${encodeURIComponent(query)}&page=${page + 1}`}
            >
              Mehr Ergebnisse laden
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
