# ADR-0015: Forum post as the base entity; events and reviews extend it

**Status:** Accepted

## Topic

How the different kinds of content (plain discussion, events, book reviews) are modeled in the database.

## Decision to make

Choose between one table per content kind, one table for everything with a type column, or a base table with extension tables.

## Options

1. A `post` table for all discussion content, plus `event` and `review` extension tables with a unique `post_id` each (current approach).
2. Separate tables `post`, `event`, `review`, each with its own title, body and comments.
3. A single `post` table with a `type` column and nullable columns for event and review fields.
4. Polymorphic comments and reactions per content kind.

## Decision

Option 1. `post` holds `title`, `content`, `user_id` and an optional `book_id`. `event` (location, `starts_at`) and `review` (rating, spoiler flag, user, book) each have a `post_id` that is unique and references `post` with cascade delete. Comments belong to `post`, so events and reviews get the same comment thread and the same page layout (`ForumPost` component). The forum post page redirects to `/forum/event/<id>` or `/forum/review/<id>` when an extension row exists.

## Why

- Comments, the forum overview, search and activity all work on one table. Events and reviews appear in those lists without special cases.
- Extra data is only stored for the kinds that need it.
- Pages for events and reviews can reuse the post rendering and add only their own header.

## Consequences

- Queries that need a field of an event or review must join the extension table. Relations are declared for this (`postRelations.event`, `postRelations.review`).
- Creating an event or review writes two rows in one transaction (`createEvent`, `createReview`). This must stay atomic.
- Deleting a post cascades to its extension row and comments; deleting a book cascades to its posts (`book_id` cascade).
- The routing has three entry points for one table (`/forum/<id>`, `/forum/event/<id>`, `/forum/review/<id>`), and the forum page must redirect correctly.
- A new content kind follows the same pattern: a new extension table with a unique `post_id`.
