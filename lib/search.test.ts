import { beforeEach, describe, expect, it, vi } from "vitest";
import { ilike } from "drizzle-orm";

const { dbMock } = vi.hoisted(() => {
  return {
    dbMock: {
      query: {
        book: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        user: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        post: {
          findMany: vi.fn().mockResolvedValue([]),
        },
      },
    },
  };
});

vi.mock("@/db", () => ({ db: dbMock }));
vi.mock("@/db/schema", () => ({
  book: {},
  author: {},
  user: {},
  post: {},
}));
vi.mock("drizzle-orm", () => ({
  asc: vi.fn(),
  desc: vi.fn(),
  ilike: vi.fn(),
  or: vi.fn(),
}));

import { globalSearch, sanitizeQuery } from "./search";

describe("globalSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMock.query.book.findMany.mockResolvedValue([]);
    dbMock.query.user.findMany.mockResolvedValue([]);
    dbMock.query.post.findMany.mockResolvedValue([]);
  });

  it("returns empty arrays for empty query", async () => {
    const results = await globalSearch("");
    expect(results).toEqual({
      books: { items: [], hasMore: false },
      users: { items: [], hasMore: false },
      posts: { items: [], hasMore: false },
    });
    expect(dbMock.query.book.findMany).not.toHaveBeenCalled();
  });

  it("returns empty arrays for whitespace-only query", async () => {
    const results = await globalSearch("   ");
    expect(results).toEqual({
      books: { items: [], hasMore: false },
      users: { items: [], hasMore: false },
      posts: { items: [], hasMore: false },
    });
  });

  it("queries all three entities in parallel", async () => {
    await globalSearch("harry");
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
    expect(dbMock.query.user.findMany).toHaveBeenCalledOnce();
    expect(dbMock.query.post.findMany).toHaveBeenCalledOnce();
  });

  it("passes the escaped query pattern to ilike", async () => {
    await globalSearch("100%");
    expect(vi.mocked(ilike).mock.calls.map(([, pattern]) => pattern)).toContain(
      "%100\\%%",
    );
  });

  it("returns results from all entities", async () => {
    const mockBook = {
      id: 1,
      title: "Test",
      coverSmallUrl: null,
      authors: [],
    };
    const mockUser = { id: "u1", username: "max", name: "Max", image: null };
    dbMock.query.book.findMany.mockResolvedValue([mockBook]);
    dbMock.query.user.findMany.mockResolvedValue([mockUser]);

    const results = await globalSearch("test");
    expect(results.books.items).toEqual([mockBook]);
    expect(results.users.items).toEqual([mockUser]);
    expect(results.posts.items).toEqual([]);
  });
});

describe("sanitizeQuery", () => {
  it("removes null bytes", () => {
    expect(sanitizeQuery("ha\0rry")).toBe("harry");
  });

  it("trims surrounding whitespace", () => {
    expect(sanitizeQuery("  harry  ")).toBe("harry");
  });

  it("returns an empty string when nothing is left", () => {
    expect(sanitizeQuery("  \0 ")).toBe("");
  });

  it("escapes LIKE wildcards and the backslash escape character", () => {
    expect(sanitizeQuery("100%_\\")).toBe("100\\%\\_\\\\");
  });

  it("caps the query at 100 characters", () => {
    expect(sanitizeQuery("a".repeat(200))).toBe("a".repeat(100));
  });
});
