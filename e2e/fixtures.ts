/**
 * Shared helpers for the Playwright E2E tests.
 *
 * Authentication bypasses OAuth: users and sessions are written straight
 * into Postgres, and the better-auth session cookie is signed here so the
 * running app accepts it. Requires `DATABASE_URL` and `BETTER_AUTH_SECRET`
 * to match the server under test.
 */
import type { BrowserContext } from "@playwright/test";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../db/schema";

const db = drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), {
  schema,
});

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

/**
 * ISBN-13 of the seeded test book.
 *
 * It is a valid ISBN, so the search UI accepts it. Because the book is
 * already in the database, the app never calls OpenLibrary for it.
 */
export const E2E_BOOK_ISBN13 = "9780261102217";

/**
 * Inserts a new user directly into the database, bypassing OAuth.
 *
 * Every call generates a fresh id, email and username, so tests can run in
 * parallel and be repeated without clashing on unique columns.
 *
 * @returns The new user's `id` and `username`.
 */
export async function createUser() {
  const suffix = randomUUID().slice(0, 8);
  const id = randomUUID();
  const username = `e2e${suffix}`;
  await db.insert(schema.user).values({
    id,
    name: `E2E ${suffix}`,
    email: `${username}@e2e.invalid`,
    username,
  });
  return { id, username };
}

/**
 * Logs a user in by creating a database session and setting its cookie.
 *
 * The cookie value follows better-auth's signed-cookie format
 * (`token.signature`, URL-encoded), where the signature is the base64
 * HMAC-SHA256 of the token keyed with `BETTER_AUTH_SECRET`. This matches
 * `signCookieValue` in better-call 1.1.8; re-check it after upgrading
 * better-auth.
 *
 * @param context - The browser context to receive the session cookie.
 * @param userId - The id of the user the session belongs to.
 */
export async function loginAs(context: BrowserContext, userId: string) {
  const token = randomBytes(24).toString("base64url");
  await db.insert(schema.session).values({
    id: randomUUID(),
    token,
    userId,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  });
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(token)
    .digest("base64");
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: encodeURIComponent(`${token}.${signature}`),
      url: BASE_URL,
    },
  ]);
}

/**
 * Ensures the test book exists in the database and returns it.
 *
 * Safe to call repeatedly: an existing row with the same ISBN is kept.
 *
 * @returns The `book` row for {@link E2E_BOOK_ISBN13}.
 * @throws If the row cannot be found after the insert.
 */
export async function seedBook() {
  await db
    .insert(schema.book)
    .values({
      openlibraryWorkKey: "/works/E2E",
      openlibraryEditionKey: "/books/E2E",
      isbn13: E2E_BOOK_ISBN13,
      title: "E2E test book",
    })
    .onConflictDoNothing();
  const book = await db.query.book.findFirst({
    where: (b, { eq }) => eq(b.isbn13, E2E_BOOK_ISBN13),
  });
  if (!book) throw new Error("E2E book seed failed");
  return book;
}
