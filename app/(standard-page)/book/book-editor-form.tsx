"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BOOK_FIELD_NAMES,
  BookFieldName,
  BookFormValues,
} from "@/lib/book-editor";
import { createBook, updateBook } from "@/lib/actions/book-editor";
import { FormEvent, useState, useTransition } from "react";

const LABELS: Record<BookFieldName, string> = {
  title: "Titel",
  description: "Beschreibung",
  series: "Reihe",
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
 */
export default function BookEditorForm({
  bookId,
  defaults,
}: {
  bookId?: number;
  defaults: BookFormValues;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {BOOK_FIELD_NAMES.map((name) => {
        const label = LABELS[name];
        const field =
          name === "description" ? (
            <Textarea
              id={name}
              name={name}
              rows={6}
              defaultValue={defaults[name]}
              className="bg-background text-foreground"
            />
          ) : (
            <Input
              id={name}
              name={name}
              defaultValue={defaults[name]}
              required={name === "title"}
              inputMode={name === "pages" ? "numeric" : undefined}
              className="bg-background text-foreground"
            />
          );

        return (
          <label
            key={name}
            htmlFor={name}
            className="flex flex-col gap-2 text-xs text-muted-foreground"
          >
            {label}
            {field}
          </label>
        );
      })}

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
