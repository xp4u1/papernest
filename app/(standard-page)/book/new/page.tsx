import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/db";
import { author } from "@/db/schema";
import { auth } from "@/lib/auth";
import { fetchBookDraftByISBN } from "@/lib/library";
import { toFormValues } from "@/lib/book-editor";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import BookEditorForm from "../book-editor-form";

/**
 * Loads the author named by the `addAuthor` query parameter, which the author
 * page sets after creating one, so the book form can select it.
 *
 * @returns the author's id and name, or `null` if the parameter is missing or unknown
 */
async function addedAuthorFrom(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(id)) return null;
  return (
    (await db.query.author.findFirst({
      where: eq(author.id, id),
      columns: { id: true, name: true },
    })) ?? null
  );
}

/**
 * Creates a book by hand. An ISBN in the query (`?isbn=`) prefills the form
 * with OpenLibrary data; nothing is saved until the moderator submits it.
 * Only logged-in users may open this page.
 */
export default async function NewBookPage({
  searchParams,
}: {
  searchParams?: Promise<{
    isbn?: string | string[];
    addAuthor?: string | string[];
  }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const { isbn: isbnParam, addAuthor } = (await searchParams) ?? {};
  const addedAuthor = await addedAuthorFrom(addAuthor);
  const isbn = (Array.isArray(isbnParam) ? isbnParam[0] : isbnParam)?.trim();

  const draft = isbn ? await fetchBookDraftByISBN(isbn) : null;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Buch anlegen</h1>

      <form method="get" className="flex gap-3 items-end">
        <label className="flex flex-col gap-2 text-xs text-muted-foreground">
          ISBN (optional): Vorschläge aus OpenLibrary laden
          <Input
            name="isbn"
            defaultValue={isbn ?? ""}
            placeholder="z. B. 978-3-453-31716-1"
            className="bg-background text-foreground"
          />
        </label>
        <Button type="submit" variant="outline" className="px-4">
          Vorschläge laden
        </Button>
      </form>

      {isbn && !draft && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Zu dieser ISBN gibt es bei OpenLibrary keine Vorschläge. Du kannst
              das Formular trotzdem von Hand ausfüllen.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        Buchdaten manuell eingeben oder korrigieren
        <span className="h-px flex-1 bg-border" />
      </div>

      <BookEditorForm
        key={isbn ?? "manual"}
        defaults={toFormValues(draft)}
        addedAuthor={addedAuthor}
      />
    </div>
  );
}
