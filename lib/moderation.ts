/**
 * Rules for approving and reverting edits in the moderation feed. The
 * database work lives in `lib/actions/moderation.ts`; these functions decide
 * what is allowed and which values a revert writes back.
 */

import type { FieldChanges } from "./changelog";

/** The parts of an edit log entry that decide whether it can be reverted. */
export type RevertableEntry = {
  kind: "create" | "update";
  status: "pending" | "approved" | "reverted";
};

/**
 * Explains why an entry cannot be reverted, or returns `null` if it can.
 * Creations are not reverted, because undoing them would mean deleting the record.
 */
export function revertBlocker(entry: RevertableEntry): string | null {
  if (entry.status === "reverted") {
    return "Diese Änderung wurde bereits zurückgesetzt.";
  }
  if (entry.kind === "create") {
    return "Das Anlegen eines Eintrags kann nicht zurückgesetzt werden.";
  }
  return null;
}

/** Sorts names so that name lists compare regardless of their order. */
export function sortedNames(names: string[]): string[] {
  return [...names].sort((a, b) => a.localeCompare(b, "de"));
}

/**
 * Checks that the record still has the values the edit wrote. If someone
 * changed a field again afterwards, the old edit must not overwrite that work.
 *
 * @param changes the changes of the entry (`{ field: { from, to } }`)
 * @param current the current values of the record, keyed like `changes`
 * @returns `null` if every changed field still has the value the edit wrote,
 *   otherwise the names of the fields that changed again
 */
export function staleFields(
  changes: FieldChanges,
  current: Record<string, unknown>,
): string[] | null {
  const stale = Object.entries(changes)
    .filter(
      ([field, change]) =>
        JSON.stringify(current[field]) !== JSON.stringify(change.to),
    )
    .map(([field]) => field);
  return stale.length === 0 ? null : stale;
}

/**
 * The inverse of an edit: each field gets its old value back, and the change
 * is logged as `to → from`, so the revert itself is visible in the changelog.
 */
export function invertChanges(changes: FieldChanges): FieldChanges {
  return Object.fromEntries(
    Object.entries(changes).map(([field, change]) => [
      field,
      { from: change.to, to: change.from },
    ]),
  );
}
