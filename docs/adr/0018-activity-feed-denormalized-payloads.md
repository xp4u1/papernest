# ADR-0018: Activity feed with denormalized payloads

**Status:** Accepted

## Topic

How the activity feed (status changes, reading progress, forum posts and comments) is stored and rendered.

## Decision to make

Choose whether feed entries reference other rows and join at read time, or copy the needed data at write time. Also choose how the varying shapes of entries are stored.

## Options

1. One `activity_event` table with a `type` column and a `jsonb` payload that holds a snapshot of the needed data (book title, user name, cover); parsed and type-checked on read (current approach).
2. Separate tables per activity type with foreign keys, joined at read time.
3. A generic event log with references only, and joins in every feed query.
4. Compute the feed on demand from the source tables (no activity table at all).

## Decision

Option 1. `activity_event` has `actor_user_id`, `activity_type` (`status`, `page`, `forum`) and `payload` (jsonb). The payload is written by `createStatusActivity`, `createPageActivity` and `createForumActivity` in `lib/activity.ts`, which read the book, user or post once and store the fields the feed needs. When feeds are read, `parseActivityPayload` checks the shape of each payload and throws on unknown structures. Type guards (`isStatusActivity`, `isPageActivity`, `isForumActivity`) narrow the union for rendering.

## Why

- The activity table grows with every action of every user: each status change, reading-progress update, forum post and comment adds one row. Over time it will be the largest table in the database.
- Every feed entry needs book titles, covers, user names and images. Reading these through joins would mean several joins per row on the largest table, and the cost grows with the table, not with the page size.
- Feeds usually show only recent entries (the home page and profile show the latest 20). For recent rows, a copied name or title is almost always still correct, so a rename that is not reflected in old entries is negligible in practice.
- Each activity is a point-in-time record: "X read pages 10–20 of Book Y" stays true when the book is later renamed.
- Adding a type needs only a new payload shape and a guard.

## Consequences

- Renamed books or users still show the old name in old activity entries. This is accepted as history but must be a known behavior.
- The payload is not validated by the database. Shape errors surface at read time, where `parseActivityPayload` throws. One bad row can break a feed page; a safer fallback is an open point.
- The payload contains copies of data, including user image URLs. Deleting a user cascades to their activity rows.
- Queries that need activity by type use the `activity_type` column; queries over payload fields use `jsonb` operators (for example `payload->>'endPage'` in `lib/streak.ts`).
- Activity rows are not updated when the source changes; there is no sync job.
