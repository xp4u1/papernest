import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock } = vi.hoisted(() => {
  return {
    dbMock: {
      query: {
        book: {
          findFirst: vi.fn(),
        },
        user: {
          findFirst: vi.fn(),
        },
      },
      insert: vi.fn(),
    },
  };
});

vi.mock("@/db", () => ({
  db: dbMock,
}));

vi.mock("@/db/schema", () => ({
  book: {},
  user: {},
  activityEvent: {},
  ReadingStatus: {},
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn(),
}));

import {
  parseActivityPayload,
  isStatusActivity,
  isPageActivity,
  createStatusActivity,
  createPageActivity,
  type StatusActivityPayload,
  type PageActivityPayload,
} from "./activity";

describe("activity.ts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMock.insert.mockReset();
    dbMock.query.book.findFirst.mockReset();
    dbMock.query.user.findFirst.mockReset();
  });

  describe("isStatusActivity", () => {
    it("returns true for valid status activity payload", () => {
      const payload: StatusActivityPayload = {
        type: "status",
        bookId: 1,
        status: "reading",
        userName: "John Doe",
        userImage: "http://example.com/avatar.jpg",
        bookTitle: "Test Book",
        bookCover: "http://example.com/cover.jpg",
      };

      expect(isStatusActivity(payload)).toBe(true);
    });

    it("returns false for page activity payload", () => {
      const payload: PageActivityPayload = {
        type: "page",
        bookId: 1,
        startPage: 0,
        endPage: 50,
        userName: "John Doe",
        userImage: null,
        bookTitle: "Test Book",
        bookCover: null,
      };

      expect(isStatusActivity(payload)).toBe(false);
    });

    it("returns false for non-object", () => {
      expect(isStatusActivity("not an object")).toBe(false);
      expect(isStatusActivity(null)).toBe(false);
      expect(isStatusActivity(undefined)).toBe(false);
    });
  });

  describe("isPageActivity", () => {
    it("returns true for valid page activity payload", () => {
      const payload: PageActivityPayload = {
        type: "page",
        bookId: 1,
        startPage: 0,
        endPage: 50,
        userName: "John Doe",
        userImage: "http://example.com/avatar.jpg",
        bookTitle: "Test Book",
        bookCover: "http://example.com/cover.jpg",
      };

      expect(isPageActivity(payload)).toBe(true);
    });

    it("returns false for status activity payload", () => {
      const payload: StatusActivityPayload = {
        type: "status",
        bookId: 1,
        status: "completed",
        userName: "John Doe",
        userImage: null,
        bookTitle: "Test Book",
        bookCover: null,
      };

      expect(isPageActivity(payload)).toBe(false);
    });

    it("returns false for non-object", () => {
      expect(isPageActivity("not an object")).toBe(false);
      expect(isPageActivity(null)).toBe(false);
    });
  });

  describe("parseActivityPayload", () => {
    describe("status payload", () => {
      it("parses valid status activity payload", () => {
        const payload = {
          type: "status",
          bookId: 1,
          status: "reading",
          userName: "John Doe",
          userImage: "http://example.com/avatar.jpg",
          bookTitle: "Test Book",
          bookCover: "http://example.com/cover.jpg",
        };

        const result = parseActivityPayload(payload);

        expect(result).toEqual(payload);
        expect(isStatusActivity(result)).toBe(true);
      });

      it("handles null userImage", () => {
        const payload = {
          type: "status",
          bookId: 1,
          status: "want_to_read",
          userName: "Jane Smith",
          userImage: null,
          bookTitle: "Test Book",
          bookCover: null,
        };

        const result = parseActivityPayload(payload);

        expect(result.userImage).toBeNull();
      });

      it("throws on missing required fields", () => {
        const payload = {
          type: "status",
          bookId: 1,
          // missing status, userName, bookTitle
        };

        expect(() => parseActivityPayload(payload)).toThrow(
          /Invalid status activity payload structure/,
        );
      });

      it("throws on wrong field types", () => {
        const payload = {
          type: "status",
          bookId: "not-a-number", // should be number
          status: "reading",
          userName: "John Doe",
          userImage: null,
          bookTitle: "Test Book",
          bookCover: null,
        };

        expect(() => parseActivityPayload(payload)).toThrow(
          /Invalid status activity payload structure/,
        );
      });
    });

    describe("page payload", () => {
      it("parses valid page activity payload", () => {
        const payload = {
          type: "page",
          bookId: 1,
          startPage: 0,
          endPage: 50,
          userName: "John Doe",
          userImage: "http://example.com/avatar.jpg",
          bookTitle: "Test Book",
          bookCover: "http://example.com/cover.jpg",
        };

        const result = parseActivityPayload(payload);

        expect(result).toEqual(payload);
        expect(isPageActivity(result)).toBe(true);
      });

      it("throws on missing page numbers", () => {
        const payload = {
          type: "page",
          bookId: 1,
          // missing startPage, endPage
          userName: "John Doe",
          userImage: null,
          bookTitle: "Test Book",
          bookCover: null,
        };

        expect(() => parseActivityPayload(payload)).toThrow(
          /Invalid page activity payload structure/,
        );
      });

      it("throws on wrong field types", () => {
        const payload = {
          type: "page",
          bookId: 1,
          startPage: "not-a-number", // should be number
          endPage: 50,
          userName: "John Doe",
          userImage: null,
          bookTitle: "Test Book",
          bookCover: null,
        };

        expect(() => parseActivityPayload(payload)).toThrow(
          /Invalid page activity payload structure/,
        );
      });
    });

    it("throws on unknown activity type", () => {
      const payload = {
        type: "unknown",
        userId: "user1",
      };

      expect(() => parseActivityPayload(payload)).toThrow(
        /Unknown activity type/,
      );
    });

    it("throws on non-object payload", () => {
      expect(() => parseActivityPayload(null)).toThrow(
        /Invalid activity payload/,
      );
      expect(() => parseActivityPayload("string")).toThrow(
        /Invalid activity payload/,
      );
      expect(() => parseActivityPayload(123)).toThrow(
        /Invalid activity payload/,
      );
    });
  });

  describe("createStatusActivity", () => {
    it("creates status activity with book and user data", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: "http://example.com/cover.jpg",
      };
      const mockUser = {
        id: "user1",
        username: "John Doe",
        image: "http://example.com/avatar.jpg",
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);
      dbMock.insert.mockReturnValue({
        values: vi.fn(),
      });

      await createStatusActivity("user1", 1, "reading");

      expect(dbMock.query.book.findFirst).toHaveBeenCalled();
      expect(dbMock.query.user.findFirst).toHaveBeenCalled();
      expect(dbMock.insert).toHaveBeenCalled();
    });

    it("throws when book not found", async () => {
      const mockUser = {
        id: "user1",
        username: "John Doe",
        image: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(null);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);

      await expect(
        createStatusActivity("user1", 999, "reading"),
      ).rejects.toThrow(/Book with id 999 not found/);

      expect(dbMock.insert).not.toHaveBeenCalled();
    });

    it("throws when user not found", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(null);

      await expect(
        createStatusActivity("nonexistent", 1, "reading"),
      ).rejects.toThrow(/User with id nonexistent not found/);

      expect(dbMock.insert).not.toHaveBeenCalled();
    });

    it("queries only necessary book and user fields", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: null,
      };
      const mockUser = {
        id: "user1",
        username: "John Doe",
        image: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);
      dbMock.insert.mockReturnValue({
        values: vi.fn(),
      });

      await createStatusActivity("user1", 1, "completed");

      expect(dbMock.query.book.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: {
            id: true,
            title: true,
            coverMediumUrl: true,
          },
        }),
      );
      expect(dbMock.query.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: {
            id: true,
            username: true,
            image: true,
          },
        }),
      );
    });
  });

  describe("createPageActivity", () => {
    it("creates page activity with book and user data", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: "http://example.com/cover.jpg",
      };
      const mockUser = {
        id: "user1",
        username: "John Doe",
        image: "http://example.com/avatar.jpg",
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);
      dbMock.insert.mockReturnValue({
        values: vi.fn(),
      });

      await createPageActivity("user1", 1, 0, 50);

      expect(dbMock.query.book.findFirst).toHaveBeenCalled();
      expect(dbMock.query.user.findFirst).toHaveBeenCalled();
      expect(dbMock.insert).toHaveBeenCalled();
    });

    it("throws when book not found", async () => {
      const mockUser = {
        id: "user1",
        username: "John Doe",
        image: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(null);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);

      await expect(createPageActivity("user1", 999, 0, 50)).rejects.toThrow(
        /Book with id 999 not found/,
      );

      expect(dbMock.insert).not.toHaveBeenCalled();
    });

    it("throws when user not found", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(null);

      await expect(createPageActivity("nonexistent", 1, 0, 50)).rejects.toThrow(
        /User with id nonexistent not found/,
      );

      expect(dbMock.insert).not.toHaveBeenCalled();
    });

    it("queries only necessary book and user fields", async () => {
      const mockBook = {
        id: 1,
        title: "Test Book",
        cover: null,
      };
      const mockUser = {
        id: "user1",
        userName: "John Doe",
        image: null,
      };
      dbMock.query.book.findFirst.mockResolvedValue(mockBook);
      dbMock.query.user.findFirst.mockResolvedValue(mockUser);
      dbMock.insert.mockReturnValue({
        values: vi.fn(),
      });

      await createPageActivity("user1", 1, 100, 150);

      expect(dbMock.query.book.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: {
            id: true,
            title: true,
            coverMediumUrl: true,
          },
        }),
      );
      expect(dbMock.query.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: {
            id: true,
            username: true,
            image: true,
          },
        }),
      );
    });
  });
});
