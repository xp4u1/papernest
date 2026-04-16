import { getUserLibrary } from "@/lib/actions/library";
import { BookCard } from "@/components/book-card";
import { AddBookModal } from "@/components/add-book-modal";

type ReadingStatus = "reading" | "completed" | "want_to_read";

const SECTIONS: { status: ReadingStatus; label: string }[] = [
  { status: "want_to_read", label: "Wunschliste" },
  { status: "reading", label: "Am Lesen" },
  { status: "completed", label: "Gelesen" },
];

export default async function LibraryPage() {
  const result = await getUserLibrary();

  if (!result.success || !result.data) {
    return <p className="p-6 text-sm text-muted-foreground">{result.error}</p>;
  }

  const entries = result.data;

  return (
    <div className="flex flex-col gap-8 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Meine Bibliothek</h1>
        <AddBookModal />
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Noch keine Bücher in deiner Bibliothek.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {SECTIONS.map(({ status, label }) => {
            const group = entries.filter((e) => e.status === status);
            return (
              <section key={status}>
                <h2 className="mb-4 text-sm font-medium text-muted-foreground">
                  {label}
                </h2>
                {group.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Noch keine Bücher hier.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {group.map((entry) => (
                      <BookCard key={entry.id} entry={entry} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
