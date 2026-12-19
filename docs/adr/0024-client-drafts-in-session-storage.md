# ADR-0024: Unsaved book editor state kept in sessionStorage

**Status:** Accepted

## Topic

How unsaved form data survives a navigation, specifically when a moderator creates a new author in the middle of editing a book.

## Decision to make

Choose where the unsaved state lives: in the URL, in a server-side draft, in browser storage, or nowhere (the user starts again).

## Options

1. Save the form and the selected authors to `sessionStorage`, keyed by editor URL, before navigating to the author page; restore on return, then delete the draft (`lib/book-editor-draft.ts`) (current approach).
2. Server-side drafts stored in the database per user.
3. Encode the form state in the URL.
4. Open the author creation in a new tab or modal and keep the book form in place.
5. Do not preserve the state.

## Decision

Option 1. `BookAuthorPicker` and the "Autor fehlt? Hier anlegen" link call `saveBookDraft` before navigating to `/author/new?returnTo=…`. The author page then redirects back to the editor with `addAuthor=<id>`, and `BookEditorForm` calls `takeBookDraft` once on mount to restore the values. Drafts are keyed by the editor URL without `addAuthor`.

## Why

- The draft is needed only for a few seconds and only for one tab, so the data does not belong in the database.
- `sessionStorage` is cleared when the tab closes and is not shared between tabs.
- Server drafts would need cleanup jobs and a table; URL encoding would expose the content and make URLs very long.

## Consequences

- Drafts exist only in the same browser tab. Opening the author page in a new tab loses them.
- If the author editing breaks the return flow, the draft stays in storage until the editor loads again, and `takeBookDraft` removes it on the next restore.
- The restore code relies on the `key` of the form to re-mount with new defaults (`key={restored ? "restored" : "initial"}`), which is an easy thing to break.
- Storage is limited per origin; very large drafts could fail silently. The code catches invalid JSON and returns an empty draft.
- A pattern for other multi-step editing flows is available but must be built deliberately.
