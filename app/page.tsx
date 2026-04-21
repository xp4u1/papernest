import { db } from "@/db";
import { populateBookByISBN } from "@/lib/library";
import { getCoverURL } from "@/lib/utils";

export default async function Home() {
  const books = await db.query.book.findMany();

  await populateBookByISBN("9781798421383");
  await populateBookByISBN("9781848549562");
  await populateBookByISBN("978-3-453-31716-1");

  return (
    <div className="flex flex-col gap-15 min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <div className="flex gap-3 items-center">
        {books.map((book) => (
          <div
            key={book.id}
            className="rounded-md flex flex-col text-center gap-5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="max-w-40 rounded-md"
              src={getCoverURL(book.cover!, "M")}
              alt="book cover"
            />
            <h1 className="font-bold">{book.title}</h1>
          </div>
        ))}

        {books.length == 0 && <p>Keine Bücher in der Datenbank</p>}
      </div>
    </div>
  );
}
