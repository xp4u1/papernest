import { asc, desc, ilike, or } from "drizzle-orm";

import { db } from "@/db";
import { author, book, post, user } from "@/db/schema";

const MAX_RESULTS = 5;

function sanitizeQuery(raw: string): string {
  return raw
    .trim()
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
}

export type SearchResults = {
  books: Awaited<ReturnType<typeof searchBooks>>;
  authors: Awaited<ReturnType<typeof searchAuthors>>;
  users: Awaited<ReturnType<typeof searchUsers>>;
  posts: Awaited<ReturnType<typeof searchPosts>>;
};

async function searchBooks(query: string) {
  return db.query.book.findMany({
    where: or(
      ilike(book.title, `%${query}%`),
      ilike(book.description, `%${query}%`),
      ilike(book.isbn10, `%${query}%`),
      ilike(book.isbn13, `%${query}%`),
    ),
    orderBy: asc(book.title),
    limit: MAX_RESULTS,
    columns: {
      id: true,
      title: true,
      cover: true,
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

async function searchAuthors(query: string) {
  return db.query.author.findMany({
    where: or(
      ilike(author.name, `%${query}%`),
      ilike(author.bio, `%${query}%`),
    ),
    orderBy: asc(author.name),
    limit: MAX_RESULTS,
    columns: {
      id: true,
      name: true,
      bio: true,
    },
  });
}

async function searchUsers(query: string) {
  return db.query.user.findMany({
    where: or(
      ilike(user.username, `%${query}%`),
      ilike(user.name, `%${query}%`),
    ),
    orderBy: asc(user.username),
    limit: MAX_RESULTS,
    columns: {
      id: true,
      username: true,
      name: true,
      image: true,
    },
  });
}

async function searchPosts(query: string) {
  return db.query.post.findMany({
    where: or(
      ilike(post.title, `%${query}%`),
      ilike(post.content, `%${query}%`),
    ),
    orderBy: desc(post.createdAt),
    limit: MAX_RESULTS,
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

export async function globalSearch(rawQuery: string): Promise<SearchResults> {
  const query = sanitizeQuery(rawQuery);
  if (!query) return { books: [], authors: [], users: [], posts: [] };

  const [books, authors, users, posts] = await Promise.all([
    searchBooks(query),
    searchAuthors(query),
    searchUsers(query),
    searchPosts(query),
  ]);

  return { books, authors, users, posts };
}