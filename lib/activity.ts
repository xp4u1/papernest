import { db } from "@/db";
import { activityEvent, book, user, ReadingStatus } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Activity event payload for reading status changes
 * Contains essential book information to avoid N+1 joins in activity feeds
 * @type {StatusActivityPayload}
 */
export type StatusActivityPayload = {
  type: "status";
  bookId: number;
  status: ReadingStatus;
  userName: string;
  userImage: string | null;
  bookTitle: string;
  bookCover: string | null;
};

/**
 * Activity event payload for reading sessions
 * Contains essential book information to avoid N+1 joins in activity feeds
 * @type {PageActivityPayload}
 */
export type PageActivityPayload = {
  type: "page";
  bookId: number;
  startPage: number;
  endPage: number;
  userName: string;
  userImage: string | null;
  bookTitle: string;
  bookCover: string | null;
};

/**
 * Discriminated union of all activity event payload types
 * Use type guards (isStatusActivity, isPageActivity) to safely narrow types
 * @type {ActivityPayload}
 */
export type ActivityPayload = StatusActivityPayload | PageActivityPayload;

/**
 * Type guard to check if payload is a status activity
 * @param {unknown} payload - The payload to check
 * @returns {boolean} True if payload is a StatusActivityPayload
 */
export function isStatusActivity(
  payload: unknown,
): payload is StatusActivityPayload {
  return (
    typeof payload === "object" &&
    payload !== null &&
    (payload as Record<string, unknown>).type === "status"
  );
}

/**
 * Type guard to check if payload is a page activity
 * @param {unknown} payload - The payload to check
 * @returns {boolean} True if payload is a PageActivityPayload
 */
export function isPageActivity(
  payload: unknown,
): payload is PageActivityPayload {
  return (
    typeof payload === "object" &&
    payload !== null &&
    (payload as Record<string, unknown>).type === "page"
  );
}

/**
 * Parse and validate an activity event payload with runtime type checking
 * Returns a properly typed payload matching one of the known activity types
 * @param {unknown} payload - The raw payload to parse
 * @returns {ActivityPayload} Validated and typed activity payload
 * @throws {Error} If payload is invalid or doesn't match any known activity type
 */
export function parseActivityPayload(payload: unknown): ActivityPayload {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid activity payload");
  }

  const data = payload as Record<string, unknown>;

  if (data.type === "status") {
    if (
      typeof data.bookId !== "number" ||
      typeof data.status !== "string" ||
      typeof data.userName !== "string" ||
      typeof data.bookTitle !== "string"
    ) {
      throw new Error("Invalid status activity payload structure");
    }
    return {
      type: "status",
      bookId: data.bookId,
      status: data.status as ReadingStatus,
      userName: data.userName,
      userImage: data.userImage === null ? null : String(data.userImage),
      bookTitle: data.bookTitle,
      bookCover: data.bookCover === null ? null : String(data.bookCover),
    };
  }

  if (data.type === "page") {
    if (
      typeof data.bookId !== "number" ||
      typeof data.startPage !== "number" ||
      typeof data.endPage !== "number" ||
      typeof data.userName !== "string" ||
      typeof data.bookTitle !== "string"
    ) {
      throw new Error("Invalid page activity payload structure");
    }
    return {
      type: "page",
      bookId: data.bookId,
      startPage: data.startPage,
      endPage: data.endPage,
      userName: data.userName,
      userImage: data.userImage === null ? null : String(data.userImage),
      bookTitle: data.bookTitle,
      bookCover: data.bookCover === null ? null : String(data.bookCover),
    };
  }

  throw new Error(`Unknown activity type: ${data.type}`);
}

/**
 * Create a status change activity entry for a user's reading list
 * Fetches book and user data from database and stores minimal information in payload to avoid N+1 joins
 * @param {string} userId - ID of the user changing the status
 * @param {number} bookId - ID of the book
 * @param {ReadingStatus} status - The new reading status (reading, completed, or want_to_read)
 * @returns {Promise<void>}
 * @throws {Error} If book or user with given IDs are not found
 */
export async function createStatusActivity(
  userId: string,
  bookId: number,
  status: ReadingStatus,
): Promise<void> {
  const [bookData, userData] = await Promise.all([
    db.query.book.findFirst({
      where: eq(book.id, bookId),
      columns: {
        id: true,
        title: true,
        cover: true,
      },
    }),
    db.query.user.findFirst({
      where: eq(user.id, userId),
      columns: {
        id: true,
        username: true,
        image: true,
      },
    }),
  ]);

  if (!bookData) {
    throw new Error(`Book with id ${bookId} not found`);
  }

  if (!userData) {
    throw new Error(`User with id ${userId} not found`);
  }

  const payload: StatusActivityPayload = {
    type: "status",
    bookId,
    status,
    userName: userData.username,
    userImage: userData.image,
    bookTitle: bookData.title,
    bookCover: bookData.cover,
  };

  await db.insert(activityEvent).values({
    actorUserId: userId,
    activityType: "status",
    payload: payload as Record<string, unknown>,
  });
}

/**
 * Create a reading session activity entry for tracking progress
 * Fetches book and user data from database and stores minimal information in payload to avoid N+1 joins
 * @param {string} userId - ID of the user reading the book
 * @param {number} bookId - ID of the book
 * @param {number} startPage - The starting page number of the reading session
 * @param {number} endPage - The ending page number of the reading session
 * @returns {Promise<void>}
 * @throws {Error} If book or user with given IDs are not found
 */
export async function createPageActivity(
  userId: string,
  bookId: number,
  startPage: number,
  endPage: number,
): Promise<void> {
  const [bookData, userData] = await Promise.all([
    db.query.book.findFirst({
      where: eq(book.id, bookId),
      columns: {
        id: true,
        title: true,
        cover: true,
      },
    }),
    db.query.user.findFirst({
      where: eq(user.id, userId),
      columns: {
        id: true,
        username: true,
        image: true,
      },
    }),
  ]);

  if (!bookData) {
    throw new Error(`Book with id ${bookId} not found`);
  }

  if (!userData) {
    throw new Error(`User with id ${userId} not found`);
  }

  const payload: PageActivityPayload = {
    type: "page",
    bookId,
    startPage,
    endPage,
    userName: userData.username,
    userImage: userData.image,
    bookTitle: bookData.title,
    bookCover: bookData.cover,
  };

  await db.insert(activityEvent).values({
    actorUserId: userId,
    activityType: "page",
    payload: payload as Record<string, unknown>,
  });
}
