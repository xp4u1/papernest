import ForumEntryCard from "@/components/forum-entry-card";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { getCoverURL } from "@/lib/library";
import { redirect } from "next/navigation";

export default async function BookPage() {
  const book = await db.query.book.findFirst({
    offset: 2,
    with: {
      authors: {
        with: {
          author: true,
        },
      },
    },
  });
  if (!book) return redirect("/");

  return (
    <div>
      <header className="flex gap-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="rounded-sm shadow-xl"
          src={getCoverURL(book.cover!, "M")}
          alt="cover"
        />

        <div className="flex flex-col gap-5 justify-end">
          <h1 className="font-heading font-bold text-7xl text-zinc-700">
            {book.title}
          </h1>
          <p className="font-heading text-xl italic text-zinc-700">
            {book.authors.map((author) => author.author.name).join(", ")}
          </p>
        </div>
      </header>

      <div className="flex gap-15">
        <div className="flex-1 flex flex-col gap-5">
          <h1 className="font-bold font-heading text-lg mt-10">
            Zusammenfassung
          </h1>
          <Card className="max-w-200">
            <CardContent>
              <p>{book.description ?? "Keine Beschreibung vorhanden"}</p>
            </CardContent>
          </Card>

          <h1 className="font-bold font-heading text-lg mt-5">Community</h1>
          <div className="flex flex-col gap-3">
            <ForumEntryCard
              id={1}
              title="Frühlingsbücher"
              username="Dorothea"
              image=""
              ago="vor 8 Minuten"
            ></ForumEntryCard>
            <ForumEntryCard
              id={1}
              title="[Spoiler] Die Bremer Stadtmusikanten - Diskussion "
              username="Wilhelm"
              image=""
              ago="vor 12 Minuten"
            ></ForumEntryCard>
            <ForumEntryCard
              id={1}
              title="[Spoiler] Der Wolf und die sieben jungen Geißlein - Diskussion"
              username="Jacob"
              image=""
              ago="vor 15 Minuten"
            ></ForumEntryCard>
          </div>
        </div>

        <div className="max-w-120 flex flex-col gap-5">
          <h1 className="font-bold font-heading text-lg mt-10">Details</h1>
          <Card className="max-w-200">
            <CardContent className="flex flex-col gap-3">
              {book.publishedDate && (
                <div>
                  <p className="text-muted-foreground">Veröffentlichung</p>
                  <p>{book.publishedDate}</p>
                </div>
              )}

              {book.publishers && (
                <div>
                  <p className="text-muted-foreground">Verlag</p>
                  <p>{book.publishers.join(", ")}</p>
                </div>
              )}

              {book.isbn10 && (
                <div>
                  <p className="text-muted-foreground">ISBN-10</p>
                  <p>{book.isbn10}</p>
                </div>
              )}

              {book.isbn13 && (
                <div>
                  <p className="text-muted-foreground">ISBN-13</p>
                  <p>{book.isbn13}</p>
                </div>
              )}

              {book.pages && (
                <div>
                  <p className="text-muted-foreground">Seitenanzahl</p>
                  <p>{book.pages}</p>
                </div>
              )}

              {book.physicalFormat && (
                <div>
                  <p className="text-muted-foreground">Physisches Format</p>
                  <p>{book.physicalFormat}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <h1 className="font-bold font-heading text-lg mt-10">Themen</h1>
          <Card className="max-w-200">
            <CardContent className="flex flex-col gap-3">
              {book.subjectPeople && (
                <div>
                  <p className="text-muted-foreground">Charaktere</p>
                  <p>{book.subjectPeople.join(", ")}</p>
                </div>
              )}

              {book.subjectPlaces && (
                <div>
                  <p className="text-muted-foreground">Orte</p>
                  <p>{book.subjectPlaces.join(", ")}</p>
                </div>
              )}

              {book.subjectTimes && (
                <div>
                  <p className="text-muted-foreground">Zeit</p>
                  <p>{book.subjectTimes.join(", ")}</p>
                </div>
              )}

              {book.subjects && (
                <div>
                  <p className="text-muted-foreground">Schlagwörter</p>
                  <p>{book.subjects.join(", ")}</p>
                </div>
              )}

              {!(
                book.subjectPeople ||
                book.subjectPlaces ||
                book.subjectTimes ||
                book.subjects
              ) && (
                <p>
                  Wir haben leider keine weiteren Informationen über das Buch.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
