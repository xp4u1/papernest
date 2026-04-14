import { db } from "@/db";
import BookTable from "./book-table";
import { book } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function BookshelfPage() {
  const books = await db.query.book.findMany({ orderBy: book.title });

  return (
    <div className="flex flex-col gap-15">
      {/* todo: toggleable bookshelf view using the book covers */}

      <section className="flex flex-col">
        <h1 className="font-bold font-heading text-lg mb-3">
          Momentan am Lesen
        </h1>

        <BookTable books={books} />

        <Button className="mt-5 self-end">
          <Plus />
          Buch hinzufügen
        </Button>
      </section>

      <section>
        <h1 className="font-bold font-heading text-lg mb-3">Bereits gelesen</h1>

        <BookTable books={[]} />
      </section>
    </div>
  );
}
