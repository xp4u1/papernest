"use server";

import { db } from "@/db";
import { book } from "@/db/schema";
import { auth } from "@/lib/auth";
import { sanitizeQuery } from "@/lib/search";
import { ilike } from "drizzle-orm";
import { headers } from "next/headers";

const MAX_RESULTS = 8;

/**
 * Searches the series names already used by books, for the book editor's series picker.
 *
 * Any logged-in user may search, since the series picker is part of the book editor.
 *
 * @param query - Part of the series name. Blank queries return nothing.
 * @returns Up to {@link MAX_RESULTS} distinct series names, or an empty list.
 */
export async function searchSeries(query: string): Promise<string[]> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];

  const term = sanitizeQuery(query);
  if (!term) return [];

  const rows = await db
    .selectDistinct({ series: book.series })
    .from(book)
    .where(ilike(book.series, `%${term}%`))
    .orderBy(book.series)
    .limit(MAX_RESULTS);

  return rows.flatMap((row) => (row.series ? [row.series] : []));
}
