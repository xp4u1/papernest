import { asc, desc, ilike, or } from "drizzle-orm";

import { db } from "@/db";
import { book, post, user } from "@/db/schema";
import { clampPage, takePage, type Page } from "./pagination";

const PAGE_SIZE = 8;

/**
 * Makes a user-typed search string safe to put into an `ilike` pattern.
 *
 * Removes null bytes, trims whitespace and caps the length at 100 characters.
 * Escapes `\`, `%` and `_` so they match literally instead of acting as
 * LIKE wildcards.
 *
 * @param raw - The query exactly as the user sent it.
 * @returns The cleaned query, or `""` if nothing is left.
 */
export function sanitizeQuery(raw: string): string {
  return raw
    .replaceAll("\0", "")
    .trim()
    .slice(0, 100)
    .replace(/[\\%_]/g, "\\$&");
}

export type SearchResults = {
  books: Page<Awaited<ReturnType<typeof searchBooks>>>;
  users: Page<Awaited<ReturnType<typeof searchUsers>>>;
  posts: Page<Awaited<ReturnType<typeof searchPosts>>>;
};

async function searchBooks(query: string, limit: number) {
  return db.query.book.findMany({
    where: or(
      ilike(book.title, `%${query}%`),
      ilike(book.description, `%${query}%`),
      ilike(book.isbn10, `%${query}%`),
      ilike(book.isbn13, `%${query}%`),
    ),
    orderBy: asc(book.title),
    limit,
    columns: {
      id: true,
      title: true,
      coverSmallUrl: true,
    },
    with: {
      authors: {
        with: {
          author: {
            columns: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}

async function searchUsers(query: string, limit: number) {
  return db.query.user.findMany({
    where: or(
      ilike(user.username, `%${query}%`),
      ilike(user.name, `%${query}%`),
    ),
    orderBy: asc(user.username),
    limit,
    columns: {
      id: true,
      username: true,
      name: true,
      image: true,
    },
  });
}

/**
 * Builds the condition that matches posts whose title or content contains `query`.
 *
 * @param query - A query already passed through {@link sanitizeQuery}.
 * @returns A SQL condition for a `where` clause.
 */
export function postTextFilter(query: string) {
  return or(ilike(post.title, `%${query}%`), ilike(post.content, `%${query}%`));
}

async function searchPosts(query: string, limit: number) {
  return db.query.post.findMany({
    where: postTextFilter(query),
    orderBy: desc(post.createdAt),
    limit,
    columns: {
      id: true,
      title: true,
      createdAt: true,
    },
    with: {
      user: {
        columns: {
          username: true,
          image: true,
        },
      },
    },
  });
}

/**
 * Searches books, users and forum posts for one query, one page at a time.
 *
 * Each section is fetched with `limit + 1` rows so that {@link takePage} can
 * report whether a next page exists. Page sizes are `PAGE_SIZE` per section.
 *
 * @param rawQuery - The query as the user typed it. It is sanitized first.
 * @param page - The page to load, starting at 1. Clamped to 1..{@link MAX_PAGE}.
 * @returns One {@link Page} per section. An empty or blank query returns empty pages without querying.
 */
export async function globalSearch(
  rawQuery: string,
  page: number = 1,
): Promise<SearchResults> {
  const query = sanitizeQuery(rawQuery);
  const limit = clampPage(page) * PAGE_SIZE;
  if (!query)
    return {
      books: takePage([], limit),
      users: takePage([], limit),
      posts: takePage([], limit),
    };

  const [books, users, posts] = await Promise.all([
    searchBooks(query, limit + 1),
    searchUsers(query, limit + 1),
    searchPosts(query, limit + 1),
  ]);

  return {
    books: takePage(books, limit),
    users: takePage(users, limit),
    posts: takePage(posts, limit),
  };
}
