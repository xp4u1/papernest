# ADR-0016: Invariants enforced in the database

**Status:** Accepted

## Topic

Where data rules are enforced: in application code only, or also as database constraints.

## Decision to make

Decide how far the database should protect its own consistency, and which rules belong to the application.

## Options

1. Enforce the important rules in the database (unique, check, not null, foreign keys, enums) and also validate in the application (current approach).
2. Enforce rules only in application code.
3. Enforce rules only in the database (triggers and procedures).

## Decision

Option 1. The schema (`db/schema.ts`) declares:

- unique keys: `user.username`, `user.email`, `book.isbn_10`, `book.isbn_13`, `book.openlibrary_edition_key`, `review (user_id, book_id)`, `bookshelf_entry (user_id, book_id)`, `friendship (requester_id, addressee_id)`, `event.post_id`, `review.post_id`;
- check constraints: `review_rating_range` (1–5), `friendship_not_self`, `edit_log_target_check` (exactly one of `book_id` / `author_id`);
- enums: `profile_visibility`, `reading_status`, `friendship_status`, `edit_kind`, `edit_status`;
- foreign keys with `cascade` (or `set null` for reviewer ids).

The application also checks these rules, so users get German messages instead of raw database errors. The unique violation (`23505`) is caught and turned into a message in `createBook` and `createReview`.

## Why

- Race conditions are real: two concurrent requests can pass an application check. The database constraint is the final guard.
- Constraints document the data model in one place.
- Cascades keep the data consistent when parents are deleted, without application code for every case.

## Consequences

- Constraint violations must be translated in the action (`isUniqueViolation`). Other constraint errors currently surface as generic failures.
- Changing a constraint needs a migration, and existing data must satisfy it (ADR-0007).
- Some rules are not in the database (for example, a reviewer must be a community mod, and the author name must be unique across authors, which is checked only in application code with `nameIsTaken`). These rules can still be broken by direct database writes.
- Schema and business rules are spread across two places. The team must check both when a rule changes.
