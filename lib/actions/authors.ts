"use server";

import { db } from "@/db";
import { author } from "@/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { ilike } from "drizzle-orm";

/** Maximum number of suggestions the author picker shows. */
const MAX_RESULTS = 8;

/**
 * Searches book authors by name for the event editor's author picker.
 *
 * Any logged-in user may search, since the author picker is part of the book editor.
 *
 * @param query - Part of the author's name. Blank queries return nothing.
 * @returns Up to {@link MAX_RESULTS} matching authors, or an empty list.
 */
export async function searchAuthors(query: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];

  const term = query.trim();
  if (!term) return [];

  return await db
    .select({ id: author.id, name: author.name })
    .from(author)
    .where(ilike(author.name, `%${term}%`))
    .orderBy(author.name)
    .limit(MAX_RESULTS);
}
