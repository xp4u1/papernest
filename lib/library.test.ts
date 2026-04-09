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

import { populateBookByISBN, isValidISBN, getCoverURL } from "./library";

describe("library.ts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    dbMock.insert.mockReset();
    dbMock.query.book.findFirst.mockReset();
    dbMock.query.author.findFirst.mockReset();
  });

  describe("isValidISBN", () => {
    it("validates valid ISBN-10", () => {
      expect(isValidISBN("0451524934")).toBe(true);
    });

    it("validates valid ISBN-13", () => {
      expect(isValidISBN("9780451524935")).toBe(true);
    });

    it("rejects ISBN with hyphens", () => {
      expect(isValidISBN("0-451-52493-4")).toBe(false);
    });

    it("rejects ISBN with spaces", () => {
      expect(isValidISBN("0 451 52493 4")).toBe(false);
    });

    it("rejects short ISBN", () => {
      expect(isValidISBN("045152")).toBe(false);
    });

    it("rejects empty string", () => {
      expect(isValidISBN("")).toBe(false);
    });

    it("rejects ISBN with non-digit characters", () => {
      expect(isValidISBN("045152493X")).toBe(false);
    });
  });

  describe("getCoverURL", () => {
    it("generates correct small cover URL", () => {
      const url = getCoverURL("123456", "S");
      expect(url).toBe("https://covers.openlibrary.org/b/id/123456-S.jpg");
    });

    it("generates correct medium cover URL", () => {
      const url = getCoverURL("789012", "M");
      expect(url).toBe("https://covers.openlibrary.org/b/id/789012-M.jpg");
    });

    it("generates correct large cover URL", () => {
      const url = getCoverURL("345678", "L");
      expect(url).toBe("https://covers.openlibrary.org/b/id/345678-L.jpg");
    });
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
