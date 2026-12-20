"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AUTHOR_FIELD_NAMES,
  AuthorFieldName,
  AuthorFormValues,
} from "@/lib/author-editor";
import { createAuthor, updateAuthor } from "@/lib/actions/author-editor";
import Link from "next/link";
import { FormEvent, useState, useTransition } from "react";

/** German form labels of the author fields. */
const LABELS: Record<AuthorFieldName, string> = {
  name: "Name",
  aliases: "Weitere Namen / Pseudonyme (durch Komma getrennt)",
  bio: "Biografie",
  birthDate: "Geburtsdatum",
  deathDate: "Sterbedatum",
};

/** Example input shown in the date fields. */
const PLACEHOLDERS: Partial<Record<AuthorFieldName, string>> = {
  birthDate: "z. B. 1883-07-03 oder 1883",
  deathDate: "z. B. 1924-06-03 oder 1924",
};

/**
 * Editor form for an author. Without `authorId` it creates an author, with it
 * it saves changes to the existing one.
 */
export default function AuthorEditorForm({
  authorId,
  defaults,
  openlibraryKey,
  returnTo,
  backHref,
}: {
  authorId?: number;
  defaults: AuthorFormValues;
  openlibraryKey?: string | null;
  /** Book editor address to return to after creating the author. */
  returnTo?: string | null;
  /** Book editor address to go back to after editing an author. */
  backHref?: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    setSaved(false);

    startTransition(async () => {
      const result =
        authorId === undefined
          ? await createAuthor(formData)
          : await updateAuthor(authorId, formData);
      if (result && "error" in result) {
        setError(result.error);
      } else if (result && "success" in result) {
        setSaved(true);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {AUTHOR_FIELD_NAMES.map((name) => {
        const field =
          name === "bio" ? (
            <Textarea
              id={name}
              name={name}
              rows={8}
              defaultValue={defaults[name]}
              className="bg-background text-foreground"
            />
          ) : (
            <Input
              id={name}
              name={name}
              defaultValue={defaults[name]}
              placeholder={PLACEHOLDERS[name]}
              required={name === "name"}
              className="bg-background text-foreground"
            />
          );

        return (
          <label
            key={name}
            htmlFor={name}
            className="flex flex-col gap-2 text-xs text-muted-foreground"
          >
            {LABELS[name]}
            {field}
          </label>
        );
      })}

      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}

      {openlibraryKey && (
        <p className="text-xs text-muted-foreground">
          Herkunft: OpenLibrary ({openlibraryKey})
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {backHref && (
        <Link href={backHref} className="text-xs underline">
          Zurück zum Buch
        </Link>
      )}

      {saved && (
        <p role="status" className="text-xs text-muted-foreground">
          Gespeichert.
        </p>
      )}

      <div className="flex w-full justify-end">
        <Button color="primary" disabled={isPending}>
          {authorId === undefined ? "Autor anlegen" : "Änderungen speichern"}
        </Button>
      </div>
    </form>
  );
}
