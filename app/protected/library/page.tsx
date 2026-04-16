import { getUserLibrary } from "@/lib/actions/library";

export default async function LibraryPage() {
  const result = await getUserLibrary();

  if (!result.success) {
    return <p>{result.error}</p>;
  }

  if (!result.success || !result.data) {
    return <p>{result.error}</p>;
  }

  return (
    <div>
      <h1>Meine Bibliothek</h1>
      {result.data.length === 0 ? (
        <p>Noch keine Bücher in deiner Bibliothek.</p>
      ) : (
        <ul>
          {result.data.map((entry) => (
            <li key={entry.id}>
              <p>{entry.book.title}</p>
              <p>{entry.book.authors.map((a) => a.author.name).join(", ")}</p>
              <p>{entry.status}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
