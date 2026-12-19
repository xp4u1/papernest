"use client";

import { Input } from "@/components/ui/input";
import { searchSeries } from "@/lib/actions/series";
import { KeyboardEvent, useEffect, useState } from "react";

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Text input for the series name of a book, with suggestions from the series
 * already used by other books. Books are grouped by the exact name, so picking
 * a suggestion keeps the spelling consistent.
 */
export default function BookSeriesPicker({
  id,
  defaultValue = "",
}: {
  id: string;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const found = await searchSeries(value);
      if (active) setResults(found);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value]);

  const term = value.trim();
  const suggestions = term ? results.filter((name) => name !== term) : [];

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter picks a suggestion instead of submitting the book form.
    if (event.key === "Enter") event.preventDefault();
  };

  return (
    <div className="flex flex-col gap-2">
      <Input
        id={id}
        name={id}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Reihe suchen oder neu eintippen"
        className="bg-background text-foreground"
      />

      {suggestions.length > 0 && (
        <ul className="flex flex-col border bg-background">
          {suggestions.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => {
                  setValue(name);
                  setResults([]);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-muted"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
