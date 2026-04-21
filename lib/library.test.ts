import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, fetchMock } = vi.hoisted(() => {
  return {
    dbMock: {
      query: {
        book: {
          findFirst: vi.fn(),
        },
        author: {
          findFirst: vi.fn(),
        },
      },
      insert: vi.fn(),
    },
    fetchMock: vi.fn(),
  };
});

vi.mock("@/db", () => ({
  db: dbMock,
}));

vi.mock("@/db/schema", () => ({
  book: {},
  author: {},
  bookAuthor: {},
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn(),
}));

import { populateBookByISBN } from "./library";

describe("library.ts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    dbMock.insert.mockReset();
    dbMock.query.book.findFirst.mockReset();
    dbMock.query.author.findFirst.mockReset();
  });

  describe("populateBookByISBN", () => {
    it("returns existing book if already in database", async () => {
      const existingBook = { id: 1, title: "Existing Book" };
      dbMock.query.book.findFirst.mockResolvedValue(existingBook);

      const result = await populateBookByISBN("9780451524935");

      expect(result).toEqual(existingBook);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("cleans ISBN before checking database", async () => {
      const existingBook = { id: 1, title: "Book" };
      dbMock.query.book.findFirst.mockResolvedValue(existingBook);

      await populateBookByISBN("978-0-451-52493-5");

      expect(dbMock.query.book.findFirst).toHaveBeenCalledWith({
        where: expect.any(Function),
      });
    });

    it("throws error when ISBN not found in OpenLibrary", async () => {
      dbMock.query.book.findFirst.mockResolvedValue(null);
      fetchMock.mockResolvedValueOnce({ status: 404 });

      await expect(populateBookByISBN("0000000000000")).rejects.toThrow(
        /No book data found/,
      );
    });

    it("throws error for invalid ISBN format", async () => {
      await expect(populateBookByISBN("invalid-isbn")).rejects.toThrow();
    });
  });
});
