"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import BookAuthorPicker from "@/components/book-author-picker";
import BookSeriesPicker from "@/components/book-series-picker";
import {
  BOOK_FIELD_NAMES,
  BookFieldName,
  BookFormValues,
} from "@/lib/book-editor";
import {
  BookDraft,
  draftKey,
  saveBookDraft,
  takeBookDraft,
} from "@/lib/book-editor-draft";
import { createBook, updateBook } from "@/lib/actions/book-editor";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  FormEvent,
  Fragment,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";

/** An author offered by the author picker: id and name. */
type AuthorOption = { id: number; name: string };

/** German form labels of the book fields. */
const LABELS: Record<BookFieldName, string> = {
  title: "Titel",
  description: "Beschreibung",
  series: "Reihe",
  seriesPosition: "Position in der Reihe (z. B. 3 oder 1,5)",
  subjects: "Themen / Tags (durch Komma getrennt)",
  subjectPeople: "Personen (durch Komma getrennt)",
  subjectPlaces: "Orte (durch Komma getrennt)",
  subjectTimes: "Zeiten (durch Komma getrennt)",
  isbn10: "ISBN-10",
  isbn13: "ISBN-13",
  publishedDate: "Erscheinungsdatum",
  pages: "Seitenzahl",
  physicalFormat: "Format",
  language: "Sprache",
  publishers: "Verlage (durch Komma getrennt)",
  coverSmallUrl: "Cover klein (https-Link)",
  coverMediumUrl: "Cover mittel (https-Link)",
  coverLargeUrl: "Cover groß (https-Link)",
};

/**
 * Editor form for a book. With `bookId` it edits an existing book, without it
 * it creates one. Values are prefilled from the database or from OpenLibrary;
 * nothing is saved until the form is submitted.
 *
 * `addedAuthor` is the author the moderator just created on the author page.
 * When it is set, the unsaved form is restored from the draft stored before
 * leaving, and the new author is selected.
 */
export default function BookEditorForm({
  bookId,
  defaults,
  initialAuthors = [],
  addedAuthor = null,
  openlibrary,
}: {
  bookId?: number;
  defaults: BookFormValues;
  initialAuthors?: AuthorOption[];
  addedAuthor?: AuthorOption | null;
  /** OpenLibrary keys of a stored book (work = book, edition), shown as its origin. */
  openlibrary?: { workKey: string | null; editionKey: string | null } | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState<BookDraft | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentHref = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    if (addedAuthor) {
      // The draft is only read when returning from the author page.
      // shortcut: sessionStorage is only readable in the browser,
      // so this must run in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRestored(takeBookDraft(draftKey(window.location.href)));
    }
    // Only on mount: the draft belongs to this single return trip.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const values = restored?.values ?? {};
  let authors = restored?.authors ?? initialAuthors;
  if (addedAuthor) {
    // Use the current name: it may have been changed in the author editor.
    authors = authors.some((author) => author.id === addedAuthor.id)
      ? authors.map((author) =>
          author.id === addedAuthor.id ? addedAuthor : author,
        )
      : [...authors, addedAuthor];
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result =
        bookId === undefined
          ? await createBook(formData)
          : await updateBook(bookId, formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  function keepDraftAndGoToAuthors() {
    if (formRef.current) {
      saveBookDraft(draftKey(currentHref), formRef.current);
    }
  }

  const authorsBlock = (
    <div className="flex flex-col gap-2 text-xs text-muted-foreground">
      Autoren
      <BookAuthorPicker
        key={restored ? "restored" : "initial"}
        initialAuthors={authors}
        initialNewNames={restored?.newAuthorNames ?? []}
      />
      <Link
        href={`/author/new?returnTo=${encodeURIComponent(draftKey(currentHref))}`}
        onClick={keepDraftAndGoToAuthors}
        className="underline"
      >
        Autor fehlt? Hier anlegen
      </Link>
    </div>
  );

  return (
    <form
      key={restored ? "restored" : "initial"}
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-5"
    >
      {BOOK_FIELD_NAMES.map((name) => {
        const field =
          name === "description" ? (
            <Textarea
              id={name}
              name={name}
              rows={6}
              defaultValue={values[name] ?? defaults[name]}
              className="bg-background text-foreground"
            />
          ) : name === "series" ? (
            <BookSeriesPicker
              id={name}
              defaultValue={values[name] ?? defaults[name]}
            />
          ) : (
            <Input
              id={name}
              name={name}
              defaultValue={values[name] ?? defaults[name]}
              required={name === "title"}
              inputMode={
                name === "pages"
                  ? "numeric"
                  : name === "seriesPosition"
                    ? "decimal"
                    : undefined
              }
              className="bg-background text-foreground"
            />
          );

        return (
          <Fragment key={name}>
            <label
              htmlFor={name}
              className="flex flex-col gap-2 text-xs text-muted-foreground"
            >
              {LABELS[name]}
              {field}
            </label>
            {name === "title" && authorsBlock}
          </Fragment>
        );
      })}

      {openlibrary && (openlibrary.workKey || openlibrary.editionKey) && (
        <p className="text-xs text-muted-foreground">
          Herkunft: OpenLibrary (
          {[
            openlibrary.workKey && `Buch: ${openlibrary.workKey}`,
            openlibrary.editionKey && `Ausgabe: ${openlibrary.editionKey}`,
          ]
            .filter(Boolean)
            .join(", ")}
          )
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="flex w-full justify-end">
        <Button color="primary" disabled={isPending}>
          {bookId === undefined ? "Buch anlegen" : "Änderungen speichern"}
        </Button>
      </div>
    </form>
  );
}
