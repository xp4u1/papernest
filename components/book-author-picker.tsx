"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_AUTHOR_NAME_LENGTH } from "@/lib/book-editor";
import { draftKey, saveBookDraft } from "@/lib/book-editor-draft";
import { searchAuthors } from "@/lib/actions/authors";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { KeyboardEvent, useEffect, useState } from "react";

/** An author offered by the picker: id and name. */
type AuthorOption = { id: number; name: string };

/** Wait this long after the last keystroke before searching authors. */
const SEARCH_DEBOUNCE_MS = 250;

/**
 * Lets a moderator set the authors of a book. Authors are either picked from
 * the existing ones or typed as new names, which are created when the book is saved.
 *
 * Renders hidden `authorIds` (existing) and `newAuthorNames` (new) inputs, so
 * the values are submitted with the surrounding form.
 */
export default function BookAuthorPicker({
  initialAuthors = [],
  initialNewNames = [],
}: {
  initialAuthors?: AuthorOption[];
  initialNewNames?: string[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  /** Draft key of this editor page; the author editor returns to it. */
  const currentKey = draftKey(`${pathname}?${searchParams.toString()}`);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AuthorOption[]>([]);
  const [selected, setSelected] = useState<AuthorOption[]>(initialAuthors);
  const [newNames, setNewNames] = useState<string[]>(initialNewNames);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const found = await searchAuthors(query);
      if (active) setResults(found);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const term = query.trim();
  const selectedIds = new Set(selected.map((author) => author.id));
  const visibleResults = term
    ? results.filter((author) => !selectedIds.has(author.id))
    : [];

  const isKnownName = (name: string) => {
    const lower = name.toLowerCase();
    return (
      newNames.some((known) => known.toLowerCase() === lower) ||
      selected.some((author) => author.name.toLowerCase() === lower)
    );
  };
  const canAddNew = term !== "" && !isKnownName(term);
  const exactExisting = results.some(
    (author) => author.name.toLowerCase() === term.toLowerCase(),
  );

  /** Keeps the unsaved book form before leaving for an author editor. */
  const keepDraft = (element: HTMLElement) => {
    const form = element.closest("form");
    if (form) saveBookDraft(currentKey, form);
  };

  const select = (author: AuthorOption) => {
    setSelected((current) => [...current, author]);
    setQuery("");
    setResults([]);
  };

  const addNew = () => {
    if (!canAddNew) return;
    setNewNames((current) => [...current, term]);
    setQuery("");
    setResults([]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter adds the author instead of submitting the book form.
    if (event.key !== "Enter") return;
    event.preventDefault();
    const exact = visibleResults.find(
      (author) => author.name.toLowerCase() === term.toLowerCase(),
    );
    if (exact) {
      select(exact);
    } else if (canAddNew) {
      addNew();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Autor suchen oder neu eintippen"
        maxLength={MAX_AUTHOR_NAME_LENGTH}
        className="bg-background text-foreground"
      />

      {term !== "" && (visibleResults.length > 0 || canAddNew) && (
        <ul className="flex flex-col border bg-background">
          {visibleResults.map((author) => (
            <li key={author.id}>
              <button
                type="button"
                onClick={() => select(author)}
                className="w-full px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-muted"
              >
                {author.name}
              </button>
            </li>
          ))}
          {canAddNew && !exactExisting && (
            <li>
              <button
                type="button"
                onClick={addNew}
                className="w-full px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-muted"
              >
                „{term}“ als neuen Autor anlegen
              </button>
            </li>
          )}
        </ul>
      )}

      {(selected.length > 0 || newNames.length > 0) && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((author) => (
            <li key={`id-${author.id}`}>
              <input
                type="hidden"
                name="authorIds"
                value={author.id}
                data-name={author.name}
              />
              <span className="inline-flex items-center border">
                <Link
                  href={`/author/${author.id}/edit?returnTo=${encodeURIComponent(currentKey)}`}
                  onClick={(event) => keepDraft(event.currentTarget)}
                  className="px-2 py-1 text-xs text-foreground underline-offset-2 hover:underline"
                >
                  {author.name}
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setSelected((current) =>
                      current.filter((item) => item.id !== author.id),
                    )
                  }
                  aria-label={`${author.name} entfernen`}
                >
                  <X />
                </Button>
              </span>
            </li>
          ))}
          {newNames.map((name, index) => (
            <li key={`new-${index}-${name}`}>
              <input type="hidden" name="newAuthorNames" value={name} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setNewNames((current) =>
                    current.filter((_, position) => position !== index),
                  )
                }
                aria-label={`${name} entfernen`}
              >
                {name} (neu)
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
