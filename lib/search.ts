import { asc, desc, ilike, or } from "drizzle-orm";

import { db } from "@/db";
import { book, post, user } from "@/db/schema";

const PAGE_SIZE = 5;
const MAX_PAGE = 10;

function sanitizeQuery(raw: string): string {
  return raw
    .replaceAll("\0", "")
    .trim()
    .slice(0, 100)
    .replace(/[\\%_]/g, "\\$&");
}

export type SearchResults = {
  books: Awaited<ReturnType<typeof searchBooks>>;
  booksHasMore: boolean;
  users: Awaited<ReturnType<typeof searchUsers>>;
  usersHasMore: boolean;
  posts: Awaited<ReturnType<typeof searchPosts>>;
  postsHasMore: boolean;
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

async function searchPosts(query: string, limit: number) {
  return db.query.post.findMany({
    where: or(
      ilike(post.title, `%${query}%`),
      ilike(post.content, `%${query}%`),
    ),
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

export async function globalSearch(
  rawQuery: string,
  page: number = 1,
): Promise<SearchResults> {
  const query = sanitizeQuery(rawQuery);
  if (!query)
    return {
      books: [],
      booksHasMore: false,
      users: [],
      usersHasMore: false,
      posts: [],
      postsHasMore: false,
    };

  const clampedPage = Math.min(Math.max(page, 1), MAX_PAGE);
  const fetchLimit = clampedPage * PAGE_SIZE + 1;

  const [books, users, posts] = await Promise.all([
    searchBooks(query, fetchLimit),
    searchUsers(query, fetchLimit),
    searchPosts(query, fetchLimit),
  ]);

  const trimLimit = clampedPage * PAGE_SIZE;

  return {
    books: books.slice(0, trimLimit),
    booksHasMore: books.length > trimLimit,
    users: users.slice(0, trimLimit),
    usersHasMore: users.length > trimLimit,
    posts: posts.slice(0, trimLimit),
    postsHasMore: posts.length > trimLimit,
  };
}
