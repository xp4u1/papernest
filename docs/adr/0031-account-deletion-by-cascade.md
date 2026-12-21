# ADR-0031: Account deletion by deleting the user row

**Status:** Accepted

## Topic

How a user can delete their account and what happens to their data.

## Decision to make

Choose how the right to erasure (Art. 17 GDPR) is implemented: by e-mail request to the operator, through better-auth's `deleteUser` feature, or through our own server action.

## Options

1. A manual request by e-mail; the operator deletes the user in the database.
2. better-auth's built-in `deleteUser` endpoint.
3. A server action `deleteAccount` that deletes the user row and relies on `ON DELETE CASCADE` (current approach).
4. Soft delete: mark the user as deleted and anonymize their data.

## Decision

Option 3. `deleteAccount` in `lib/actions/settings.ts` reads the session, deletes the row `user.id = session.user.id`, signs the session out and redirects to `/`. The "Konto" section of the settings sheet asks for a second confirmation before calling it.

All 12 foreign keys to `user.id` (checked in `pg_constraint`) define `onDelete`, 11 as `cascade` and 1 as `set null`: sessions, accounts, shelf, posts, comments, reviews, friendships, XP and activities are cascaded; `edit_log.reviewed_by_user_id` is set to `NULL`, so a change stays in the changelog without its reviewer.

## Why

- The privacy policy (`/privacy`) promises that users can delete their data themselves; a manual e-mail process does not scale and depends on one person.
- better-auth's endpoint expects a fresh session or an e-mail confirmation. With Discord as the only login (ADR-0011) neither is a good fit.
- The cascade rules already exist (ADR-0016), so the action is a single statement and cannot forget a table that is added later, as long as new foreign keys declare `onDelete`.
- A deleted account contributes no legal obligation to keep data, so anonymization (option 4) would only add code.

## Consequences

- Deletion is immediate and irreversible. Posts and comments of the user disappear, including replies others wrote below them.
- Changelog entries created by the user are deleted too (`edit_log.user_id` cascades); the data change itself stays in the book.
- Database backups still contain the data until they are overwritten by the backup rotation. The privacy policy says so.
- A new table with a user reference must declare `onDelete`, otherwise deleting the user fails with a foreign key error. `db/relations.test.ts` does not check this yet.
- Covered by the E2E test `e2e/account.spec.ts`.
