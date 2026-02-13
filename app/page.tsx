import { db } from "../db";

export default async function Home() {
  const result = await db.query.test.findMany();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      {result.length > 0 && (
        <p>{result.map((result) => result.content).join(", ")}</p>
      )}

      {result.length == 0 && <p>Empty database</p>}
    </div>
  );
}
