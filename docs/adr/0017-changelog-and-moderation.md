# ADR-0017: Community edits recorded in a changelog, with moderator approval and revert

**Status:** Accepted

## Topic

How changes to shared data (books and authors) are recorded, reviewed and undone.

## Decision to make

Choose how edits are stored, whether they need approval before they apply, and how mistakes are undone.

## Options

1. Edits apply immediately; each edit is written to an `edit_log` table with a JSON diff (`{ field: { from, to } }`); moderators can mark an edit approved or revert it (current approach).
2. Edits go into a pending queue and apply only after a moderator approves them.
3. Full version history with snapshots of each record (event sourcing or temporal tables).
4. No history; edits overwrite the old values.

## Decision

Option 1. Any logged-in user can create and edit books and authors (`createBook`, `updateBook`, `createAuthor`, `updateAuthor`). Each save with changes writes an `edit_log` row (`kind`: create or update, `status`: pending, approved or reverted). Only changed fields are stored. Community moderators (`communityMod` flag) can approve (`approveEdit`) or revert (`revertEdit`) edits in `/moderation`.

Reverts follow three rules (`lib/moderation.ts`):

1. A creation cannot be reverted.
2. An already reverted edit cannot be reverted again.
3. A revert is refused if a field has changed since the edit (`staleFields`). A revert writes the old values back and logs its own inverse entry, so the revert itself is visible.

## Why

- Immediate edits keep the community moving; a review queue is only needed when abuse appears.
- The changelog makes every change visible and traceable to a user.
- Storing diffs instead of snapshots keeps the table small and makes the display direct (`formatChangeValue`, `FIELD_LABELS`).
- The stale check prevents an old revert from silently overwriting newer work.

## Consequences

- Bad edits are visible immediately to everybody until a moderator reverts them. The moderation feed is the only safety net.
- Non-moderators cannot correct or revert other users' edits; they must ask a moderator.
- A revert of a record that was edited again later is blocked and must be done by hand. This is the intended behavior but can be frustrating.
- Diffs are JSON. Any change to the field list (for example adding a column) affects how old entries display, so `FIELD_LABELS` must stay complete.
- Author revert restores fields by name, and book author changes are restored by author name (`revertBook`). If an author was deleted or renamed, the revert fails with a message.
