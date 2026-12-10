import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/db";
import { author } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { ilike } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

const MAX_RESULTS = 50;

/** Author overview with search. Only community moderators may open this page. */
export default async function AuthorsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[] }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/bookshelf");
  }

  const { q: queryParam } = (await searchParams) ?? {};
  const query =
    (Array.isArray(queryParam) ? queryParam[0] : queryParam)?.trim() ?? "";

  const authors = await db.query.author.findMany({
    where: query ? ilike(author.name, `%${query}%`) : undefined,
    orderBy: author.name,
    limit: MAX_RESULTS,
    columns: { id: true, name: true, birthDate: true, deathDate: true },
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-5">
        <h1 className="font-bold font-heading text-lg">Autoren</h1>
        <Button asChild color="primary" className="px-4">
          <Link href="/author/new">Neuer Autor</Link>
        </Button>
      </div>

      <form method="get" className="flex gap-3 items-end">
        <label className="flex flex-col gap-2 text-xs text-muted-foreground">
          Autor suchen
          <Input
            name="q"
            defaultValue={query}
            placeholder="z. B. Kafka"
            className="bg-background text-foreground"
          />
        </label>
        <Button type="submit" variant="outline" className="px-4">
          Suchen
        </Button>
      </form>

      <ul className="flex flex-col divide-y border">
        {authors.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-5 px-3 py-2"
          >
            <div className="flex flex-col">
              <span className="text-sm text-foreground">{row.name}</span>
              {(row.birthDate || row.deathDate) && (
                <span className="text-xs text-muted-foreground">
                  {row.birthDate ?? "?"} – {row.deathDate ?? "?"}
                </span>
              )}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/author/${row.id}/edit`}>Bearbeiten</Link>
            </Button>
          </li>
        ))}
        {authors.length === 0 && (
          <li className="px-3 py-2 text-xs text-muted-foreground">
            Keine Autoren gefunden.
          </li>
        )}
      </ul>
    </div>
  );
}
