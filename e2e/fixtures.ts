/**
 * Shared helpers for the Playwright E2E tests.
 *
 * Authentication bypasses OAuth: users and sessions are written straight
 * into Postgres, and the better-auth session cookie is signed here so the
 * running app accepts it. Requires `DATABASE_URL` and `BETTER_AUTH_SECRET`
 * to match the server under test.
 */

import type { Browser, BrowserContext, Page, Request } from "@playwright/test";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../db/schema";

/** Database handle used by the fixtures to seed and clean up test data. */
const db = drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), {
  schema,
});

/** Base URL of the app under test. */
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
 * @param options - Set `communityMod` to create a community moderator.
 * @returns The new user's `id` and `username`.
 */
export async function createUser(options: { communityMod?: boolean } = {}) {
  const suffix = randomUUID().slice(0, 8);
  const id = randomUUID();
  const username = `e2e${suffix}`;
  await db.insert(schema.user).values({
    id,
    name: `E2E ${suffix}`,
    email: `${username}@e2e.invalid`,
    username,
    communityMod: options.communityMod ?? false,
  });
  return { id, username };
}

/**
 * Inserts a new book author with a unique name, for event author tests.
 *
 * @returns The author's `id` and `name`.
 */
export async function seedAuthor() {
  const suffix = randomUUID().slice(0, 8);
  const name = `E2E Autor ${suffix}`;
  const [row] = await db
    .insert(schema.author)
    .values({ openlibraryKey: `/authors/E2E-${suffix}`, name })
    .returning({ id: schema.author.id });
  return { id: row.id, name };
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

/**
 * Opens a new browser context logged in as `userId`.
 *
 * @param browser - The Playwright browser to create the context from.
 * @param userId - The id of the user to log in.
 * @returns The context (close it when done) and a page inside it.
 */
export async function openPageAs(browser: Browser, userId: string) {
  const context = await browser.newContext();
  await loginAs(context, userId);
  return { context, page: await context.newPage() };
}

/**
 * Captures the next Next.js server action request issued by `page`.
 *
 * The matching request is aborted, so the action never runs as the page's
 * own user. Call `replayAs` with the returned request to send it as someone
 * else.
 *
 * @param page - The page whose UI issues the action.
 * @param urlPattern - Glob of the URL that receives the action POST.
 * @returns An object whose `request` resolves to the captured request.
 */
export async function interceptServerAction(page: Page, urlPattern: string) {
  let resolveRequest!: (request: Request) => void;
  const request = new Promise<Request>((resolve) => {
    resolveRequest = resolve;
  });
  await page.route(urlPattern, async (route, req) => {
    if (req.headers()["next-action"]) {
      resolveRequest(req);
      await route.abort();
    } else {
      await route.continue();
    }
  });
  return { request };
}

/**
 * Re-sends a captured server action request with another user's session.
 *
 * The original cookie is dropped and the browser context's cookies are used
 * instead. Rejected actions return a body containing `"success":false`.
 *
 * @param context - The context whose session should send the request.
 * @param request - The request captured by {@link interceptServerAction}.
 * @returns The raw response body.
 */
export async function replayAs(context: BrowserContext, request: Request) {
  const headers = { ...request.headers() };
  for (const name of ["cookie", "host", "content-length"]) {
    delete headers[name];
  }
  const response = await context.request.post(request.url(), {
    headers,
    data: request.postDataBuffer() ?? undefined,
  });
  return response.text();
}
