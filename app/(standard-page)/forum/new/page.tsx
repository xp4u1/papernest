import NewPostForm from "./new-post-form";

export default async function NewPostPage({
  searchParams,
}: {
  searchParams?: Promise<{ book?: string | string[] }>;
}) {
  const { book } = (await searchParams) ?? {};
  const bookId = Array.isArray(book) ? book[0] : book;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Beitrag erstellen</h1>

      <NewPostForm bookId={bookId} />
    </div>
  );
}
