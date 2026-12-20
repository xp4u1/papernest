"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchAuthors } from "@/lib/actions/authors";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

/** An author offered by the picker: its id and display name. */
type AuthorOption = { id: number; name: string };

/** Wait this long after the last keystroke before searching authors. */
const SEARCH_DEBOUNCE_MS = 250;

/**
 * Lets a moderator attach one or more book authors to an event.
 *
 * Renders a hidden `authorIds` input per selected author, so the ids are submitted
 * with the surrounding form. The search box has no `name`, so it is not submitted.
 * Unlike the book author picker, it cannot create new authors.
 */
export default function EventAuthorPicker() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AuthorOption[]>([]);
  const [selected, setSelected] = useState<AuthorOption[]>([]);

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

  const selectedIds = new Set(selected.map((author) => author.id));
  const visibleResults = query.trim()
    ? results.filter((author) => !selectedIds.has(author.id))
    : [];

  const select = (author: AuthorOption) => {
    setSelected((current) => [...current, author]);
    setQuery("");
    setResults([]);
  };

  const remove = (id: number) => {
    setSelected((current) => current.filter((author) => author.id !== id));
  };

  return (
    <div className="flex flex-col gap-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Autoren suchen (optional)"
        className="bg-background"
      />

      {visibleResults.length > 0 && (
        <ul className="flex flex-col border bg-background">
          {visibleResults.map((author) => (
            <li key={author.id}>
              <button
                type="button"
                onClick={() => select(author)}
                className="w-full px-2.5 py-1.5 text-left text-xs hover:bg-muted"
              >
                {author.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((author) => (
            <li key={author.id}>
              <input type="hidden" name="authorIds" value={author.id} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => remove(author.id)}
                aria-label={`${author.name} entfernen`}
              >
                {author.name}
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
