# ADR-0020: Pagination with limit plus one and a page cap

**Status:** Accepted

## Topic

How lists (forum, search, books, authors, comments) are split into pages.

## Decision to make

Choose the pagination style (offset, cursor, "load more" links), how to detect that a next page exists, and whether to cap depth.

## Options

1. Offset pagination with a "load more" link (`?page=n`); query `limit + 1` rows and drop the extra row to know whether a next page exists (`takePage`); cap the page number at `MAX_PAGE` (current approach).
2. Cursor pagination (keyset on `created_at` and `id`).
3. A separate `count(*)` query for totals and page numbers.
4. Infinite scroll with a client-side fetch.

## Decision

Option 1. The helpers live in `lib/pagination.ts`:

- `parsePage` turns the URL parameter into a number between 1 and `MAX_PAGE` (10);
- lists fetch `page * PAGE_SIZE + 1` rows;
- `takePage` returns the visible rows and `hasMore`;
- `hasNextPage` hides the link on the last allowed page.

Page sizes are constants per list (for example `PAGE_SIZE = 4` in the forum, `8` in global search).

## Why

- The extra row avoids a `count(*)` query on every page.
- "Load more" links work without JavaScript and keep URLs shareable.
- The cap bounds how many rows one request can ask the database for, which protects against crawling the whole table with large page numbers.

## Consequences

- Maximum reachable depth is `MAX_PAGE × page size` per list. Users cannot see older content beyond it; search and filters are the way to reach it.
- Offset pagination gets slower on deep pages, which the cap limits.
- Results can shift between page loads when new rows are inserted at the top (a known drawback of offset pagination).
- Lists show no total count, so the UI cannot say "page 3 of 12".
- Each list must compute its own `limit + 1`; a forgotten `+ 1` silently removes the "more" link.
