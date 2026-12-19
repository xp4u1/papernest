# ADR-0021: OpenLibrary as a source of suggestions, not a mirror

**Status:** Accepted

## Topic

How book and author metadata from the external OpenLibrary API is used.

## Decision to make

Choose whether external metadata is copied into our database, shown live, used only to prefill forms, or not used at all. Also decide how cover images are handled.

## Options

1. Use OpenLibrary as a suggestion source: look up by ISBN, prefill the editor form, save only after a moderator confirms; cover images are referenced by URL (current approach).
2. Mirror the full OpenLibrary records into our database on first lookup and keep them updated.
3. Fetch OpenLibrary data on every page view.
4. Maintain our own book catalog without external data.
5. Store and serve cover images ourselves.

## Decision

Option 1, with two paths in the code:

- `fetchBookDraftByISBN` (used by `/book/new?isbn=`) returns suggested field values; nothing is written.
- `populateBookByISBN` (used by the bookshelf search) stores a book and its authors when an ISBN is not in the database yet. This path writes directly and is the exception to the "moderator confirms" rule.

Books keep the OpenLibrary keys (`openlibrary_work_key`, `openlibrary_edition_key`, `openlibrary_key` on authors) for origin display. Covers are stored as `https` URLs pointing to `covers.openlibrary.org` (`openlibraryCoverUrl`); the app does not host images.

## Why

- OpenLibrary data is incomplete and often inconsistent or wrong. The community editor lets people correct it before it is stored.
- Keeping our own records allows edits, reviews and shelves to reference stable local IDs.
- Hosting cover images would add storage, licensing and bandwidth costs.

## Consequences

- Two write paths exist for OpenLibrary data, and they behave differently. This should be documented near the code and kept in mind when changing either.
- Cover images depend on OpenLibrary being reachable; if it is down, covers break.
- An ISBN lookup can be slow or fail; the code returns `null` or a German error instead of failing the page.
- We depend on OpenLibrary's licensing for metadata and covers; attribution requirements are not implemented.
