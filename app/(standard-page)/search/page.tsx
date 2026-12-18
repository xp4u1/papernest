import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ForumEntryCard from "@/components/forum-entry-card";
import { globalSearch } from "@/lib/search";
import { relativeTimestamp } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const { q: qParam, page: pageParam } = (await searchParams) ?? {};
  const rawQuery = Array.isArray(qParam) ? qParam[0] : qParam;
  const searchQuery = rawQuery?.trim() ?? "";
  const rawPage = Array.isArray(pageParam) ? pageParam[0] : pageParam;
  const page = Math.min(
    Math.max(Number.parseInt(rawPage ?? "", 10) || 1, 1),
    10,
  );

  if (!searchQuery) {
    return <p className="text-muted-foreground">Gib einen Suchbegriff ein.</p>;
  }

  const results = await globalSearch(searchQuery, page);
  const hasResults =
    results.books.length > 0 ||
    results.users.length > 0 ||
    results.posts.length > 0;

  if (!hasResults) {
    return (
      <div>
        <h1 className="font-bold font-heading text-lg mb-3">
          Suchergebnisse für {'"'}
          {searchQuery}
          {'"'}
        </h1>
        <p className="text-muted-foreground">Keine Ergebnisse gefunden.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-bold font-heading text-lg">
        Suchergebnisse für {'"'}
        {searchQuery}
        {'"'}
      </h1>

      {results.books.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Bücher</h2>
          <div className="flex flex-col gap-3">
            {results.books.map((entry) => (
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

      {results.booksHasMore && (
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link
              href={`/search?q=${encodeURIComponent(searchQuery)}&page=${page + 1}`}
            >
              Mehr Ergebnisse laden
            </Link>
          </Button>
        </div>
      )}

      {results.users.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Nutzer</h2>
          <div className="flex flex-col gap-3">
            {results.users.map((entry) => (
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

      {results.usersHasMore && (
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link
              href={`/search?q=${encodeURIComponent(searchQuery)}&page=${page + 1}`}
            >
              Mehr Ergebnisse laden
            </Link>
          </Button>
        </div>
      )}

      {results.posts.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">
            Forumsbeiträge
          </h2>
          <div className="flex flex-col gap-3">
            {results.posts.map((entry) => (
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

      {results.postsHasMore && (
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link
              href={`/search?q=${encodeURIComponent(searchQuery)}&page=${page + 1}`}
            >
              Mehr Ergebnisse laden
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
