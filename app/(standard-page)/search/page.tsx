import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ForumEntryCard from "@/components/forum-entry-card";
import { isRateLimited } from "@/lib/rate-limit";
import { globalSearch } from "@/lib/search";
import { getCoverURL, relativeTimestamp } from "@/lib/utils";
import { headers } from "next/headers";
import Link from "next/link";
import Image from "next/image";

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[] }>;
}) {
  const { q: qParam } = (await searchParams) ?? {};
  const rawQuery = Array.isArray(qParam) ? qParam[0] : qParam;
  const searchQuery = rawQuery?.trim() ?? "";

  if (!searchQuery) {
    return <p className="text-muted-foreground">Gib einen Suchbegriff ein.</p>;
  }

  const ip =
    (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";

  if (isRateLimited(ip)) {
    return (
      <p className="text-destructive">
        Zu viele Anfragen. Bitte versuche es in einer Minute erneut.
      </p>
    );
  }

  const results = await globalSearch(searchQuery);
  const hasResults =
    results.books.length > 0 ||
    results.authors.length > 0 ||
    results.users.length > 0 ||
    results.posts.length > 0;

  if (!hasResults) {
    return (
      <div>
        <h1 className="font-bold font-heading text-lg mb-3">
          Suchergebnisse für &ldquo;{searchQuery}&rdquo;
        </h1>
        <p className="text-muted-foreground">Keine Ergebnisse gefunden.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-bold font-heading text-lg">
        Suchergebnisse für &ldquo;{searchQuery}&rdquo;
      </h1>

      {results.books.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Bücher</h2>
          <div className="flex flex-col gap-3">
            {results.books.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="flex gap-4 items-center">
                  {entry.cover && (
                    <Image
                      src={getCoverURL(entry.cover, "S")}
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

      {results.authors.length > 0 && (
        <section>
          <h2 className="font-bold font-heading text-lg mb-3">Autoren</h2>
          <div className="flex flex-col gap-3">
            {results.authors.map((entry) => (
              <Card key={entry.id}>
                <CardContent>
                  <h3 className="font-heading text-lg">{entry.name}</h3>
                  {entry.bio && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {entry.bio}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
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
    </div>
  );
}
