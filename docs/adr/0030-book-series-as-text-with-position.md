# ADR-0030: Book series as text with a position on the book

**Status:** Accepted

## Topic

How books are grouped into series, and how a book's place in its series is stored and shown.

## Decision to make

Decide whether a series is its own table or a text value on the book, where the position of a book within its series is stored, and how a series is shown on the book page.

## Options

1. A free-text `series` column on `book` and a `series_position` column on `book`. Books with the same series text belong to the same series; the group is built at read time (current approach).
2. A separate `series` table with a foreign key from `book`, with its own names and moderation.
3. A join table between `series` and `book` that holds the position per link.
4. Parse the OpenLibrary series text into a name and a number on import.
5. Group books at read time from the text, without storing a position.

## Decision

Option 1.

- `db/schema.ts`: `book.series` (text) and `book.series_position` (`double precision`, nullable), with the index `book_series_idx` on `series`. Migration `0022_book_series_position.sql`.
- Suggestions: `searchSeries` (`lib/actions/series.ts`) returns up to eight distinct series names that contain the query. It uses `ILIKE` and the sanitizer from ADR-0022.
- Editor: `BookSeriesPicker` (`components/book-series-picker.tsx`) renders the series field with those suggestions. `parseBookForm` (`lib/book-editor.ts`) accepts a position written as `3`, `1,5` or `1.5`, and rejects a position when no series is set.
- Changes to both fields go through the existing edit log (ADR-0017), because they are part of `BOOK_FIELD_NAMES`.
- Book page: `SeriesCard` (`app/(standard-page)/book/[slug]/series-card.tsx`) lists all books with the same series text, ordered by position with unnumbered volumes last. It shows the reading status of the logged-in user for each volume, or "Nicht im Regal".
- OpenLibrary import (`bookFieldsFromOpenLibrary` in `lib/library.ts`) copies the series text into `series` and leaves the position empty. The position is set by a moderator in the editor.

## Why

- A series is mostly a label on a book. A separate table would need its own names, merges, renames and its own changelog, and the community editor does not cover those yet.
- Storing the position on the book keeps one row per volume. A position such as `1.5` (a novella between two volumes) needs a numeric type; `double precision` covers that with less setup than `numeric`.
- Free text is what OpenLibrary provides, and the editor can prefill it without parsing (ADR-0021).
- The suggestions reduce spelling variants without a new table.

## Consequences

- Grouping is case-sensitive and exact. "Harry Potter" and "harry potter" form two series. The suggestions help, but nothing merges spelling variants. A rename means editing every book in the series.
- `double precision` stores decimal positions approximately. Positions are used for ordering and display, not for arithmetic.
- The rule "a position needs a series" is enforced only in the application (`parseBookForm`). It is not a database constraint, so direct database writes can break it. This follows the gap described in ADR-0016. A check constraint (`series_position IS NULL OR series IS NOT NULL`) would close it and needs a migration.
- The suggestion search uses `ILIKE '%…%'`, which cannot use the B-tree index `book_series_idx`. The index serves the exact-match query of the series card. The scaling risk is the same as in ADR-0022.
- The series card shows every volume, including those the user does not own. Only the reading status of the logged-in user is shown; other users' shelves stay private.
- OpenLibrary series entries such as "Band 3" are not parsed. Positions must be entered by hand until a parser is written.
