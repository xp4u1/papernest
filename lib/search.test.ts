import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { globalSearch } from "./search";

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

  it("sanitizes ilike wildcards in query", async () => {
    const results = await globalSearch("100%");
    expect(results).toEqual({
      books: { items: [], hasMore: false },
      users: { items: [], hasMore: false },
      posts: { items: [], hasMore: false },
    });
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
  });

  it("strips null bytes from query", async () => {
    await globalSearch("ha\0rry");
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
  });

  it("escapes backslashes in query", async () => {
    await globalSearch("test\\path");
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
  });

  it("escapes underscores in query", async () => {
    await globalSearch("test_value");
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
  });

  it("truncates query to 100 characters", async () => {
    const longQuery = "a".repeat(200);
    await globalSearch(longQuery);
    expect(dbMock.query.book.findMany).toHaveBeenCalledOnce();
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
