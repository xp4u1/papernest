import { FieldChanges, FIELD_LABELS, formatChangeValue } from "@/lib/changelog";

/** One changelog entry as shown in the list. */
export type EditLogEntry = {
  id: number;
  createdAt: Date;
  username: string;
  changes: unknown;
};

/**
 * Renders the changelog of a book or author, newest first. Each entry shows
 * who changed which fields, with the old and the new value. Pass entries in
 * that order; the list does not sort them.
 */
export default function EditLogList({ entries }: { entries: EditLogEntry[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-bold font-heading text-lg">Änderungen</h2>

      {entries.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Noch keine Änderungen protokolliert.
        </p>
      )}

      <ul className="flex flex-col divide-y border">
        {entries.map((entry) => {
          const changes = entry.changes as FieldChanges;
          return (
            <li key={entry.id} className="flex flex-col gap-1 px-3 py-2">
              <span className="text-xs text-muted-foreground">
                {entry.createdAt.toLocaleString("de-DE")} · {entry.username}
              </span>
              <ul className="flex flex-col gap-0.5">
                {Object.entries(changes).map(([field, change]) => (
                  <li key={field} className="text-xs text-foreground">
                    <span className="font-medium">
                      {FIELD_LABELS[field] ?? field}:
                    </span>{" "}
                    {formatChangeValue(change.from)} →{" "}
                    {formatChangeValue(change.to)}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
