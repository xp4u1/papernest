import { Book } from "@/db/schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";

export default function BookTable({ books }: { books: Book[] }) {
  return (
    <Table className="bg-card text-card-foreground border table-fixed">
      <colgroup>
        <col className="w-[55%]" />
        <col className="w-[15%]" />
        <col className="w-[15%]" />
        <col className="w-[15%]" />
      </colgroup>
      <TableHeader>
        <TableRow>
          <TableHead>Titel</TableHead>
          <TableHead className="text-center">Fortschritt</TableHead>
          <TableHead className="text-center">Bewertung</TableHead>
          <TableHead className="text-center">Typ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {books.map((book) => (
          <TableRow key={book.id}>
            <TableCell>
              <Link href={`/book/${book.id}`}>{book.title}</Link>
            </TableCell>
            <TableCell className="text-center">
              0 / {book.pages ?? "?"}
            </TableCell>
            <TableCell className="text-center"></TableCell>
            <TableCell className="text-center">{book.physicalFormat}</TableCell>
          </TableRow>
        ))}

        {books.length == 0 && (
          <TableRow className="p-3">
            <TableCell colSpan={4} className="text-center p-4">
              Keine Einträge
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
