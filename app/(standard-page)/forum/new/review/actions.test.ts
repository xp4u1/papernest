import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  txMock,
  tables,
  getSessionMock,
  headersMock,
  redirectMock,
  createForumActivityMock,
  addXpMock,
} = vi.hoisted(() => ({
  dbMock: { select: vi.fn(), transaction: vi.fn() },
  txMock: { insert: vi.fn() },
  tables: {
    book: { id: "book.id" },
    post: { id: "post.id" },
    review: { name: "review" },
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  createForumActivityMock: vi.fn(),
  addXpMock: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => tables);

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("next/headers", () => ({ headers: headersMock }));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));

vi.mock("@/lib/activity", () => ({
  createForumActivity: createForumActivityMock,
}));

vi.mock("@/lib/xp", () => ({
  addXp: addXpMock,
  XP_REWARDS: { forumPost: 10 },
}));

// Keep the real rating parser; vitest has no "@/" alias configured.
vi.mock("@/lib/reviews", () => vi.importActual("../../../../../lib/reviews"));

vi.mock("drizzle-orm", () => ({
  and: vi.fn(() => "and"),
  eq: vi.fn(() => "eq"),
}));

import { createReview } from "./actions";

function buildForm(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

const validFields = {
  title: "  Ein tolles Buch  ",
  content: "Sehr lesenswert.",
  book: "42",
  rating: "4",
};

describe("createReview", () => {
  let inserted: Map<unknown, unknown>;
  let bookRows: { id: number }[];
  let ownReviewRows: { id: number }[];

  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });
    createForumActivityMock.mockResolvedValue(undefined);

    // The action selects the book first, then the user's existing review of it.
    bookRows = [{ id: 42 }];
    ownReviewRows = [];
    dbMock.select.mockReturnValue({
      from: vi.fn().mockImplementation((table: unknown) => ({
        where: vi.fn().mockReturnValue({
          limit: vi
            .fn()
            .mockImplementation(async () =>
              table === tables.book ? bookRows : ownReviewRows,
            ),
        }),
      })),
    });

    inserted = new Map();
    txMock.insert.mockImplementation((table: unknown) => ({
      values: (rows: unknown) => {
        inserted.set(table, rows);
        return {
          returning: vi.fn().mockResolvedValue([{ id: 77 }]),
          then: (resolve: (value: undefined) => void) => resolve(undefined),
        };
      },
    }));

    dbMock.transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => unknown) => callback(txMock),
    );
  });

  it("creates the post and its review and redirects to the review page", async () => {
    const result = await createReview(buildForm(validFields));

    expect(result).toBeUndefined();
    expect(inserted.get(tables.post)).toEqual({
      title: "Ein tolles Buch",
      content: "Sehr lesenswert.",
      userId: "user-id",
      bookId: 42,
    });
    expect(inserted.get(tables.review)).toEqual({
      postId: 77,
      userId: "user-id",
      bookId: 42,
      rating: 4,
      hasSpoiler: false,
    });
    expect(createForumActivityMock).toHaveBeenCalledWith("user-id", 77, "post");
    expect(redirectMock).toHaveBeenCalledWith("/forum/review/77");
  });

  it("stores the spoiler flag when the checkbox is ticked", async () => {
    await createReview(buildForm({ ...validFields, spoiler: "on" }));

    expect(inserted.get(tables.review)).toEqual({
      postId: 77,
      userId: "user-id",
      bookId: 42,
      rating: 4,
      hasSpoiler: true,
    });
  });

  it("refuses a second review of the same book by the same user", async () => {
    ownReviewRows = [{ id: 5 }];

    const result = await createReview(buildForm(validFields));

    expect(result?.error).toMatch(/bereits bewertet/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("maps a unique-constraint violation from a concurrent submit to the same error", async () => {
    dbMock.transaction.mockRejectedValue(
      Object.assign(new Error("duplicate"), {
        cause: { code: "23505" },
      }),
    );

    const result = await createReview(buildForm(validFields));

    expect(result?.error).toMatch(/bereits bewertet/);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("rethrows other database errors", async () => {
    dbMock.transaction.mockRejectedValue(new Error("connection lost"));

    await expect(createReview(buildForm(validFields))).rejects.toThrow(
      "connection lost",
    );
  });

  it("returns an error for unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);

    const result = await createReview(buildForm(validFields));

    expect(result?.error).toMatch(/eingeloggt/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("asks for a rating when none is given", async () => {
    const withoutRating = Object.fromEntries(
      Object.entries(validFields).filter(([key]) => key !== "rating"),
    );

    const result = await createReview(buildForm(withoutRating));

    expect(result?.error).toMatch(/Bewertung/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it("rejects a rating outside 1 to 5", async () => {
    const result = await createReview(
      buildForm({ ...validFields, rating: "6" }),
    );

    expect(result?.error).toMatch(/Bewertung/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it("returns an error when the book does not exist", async () => {
    bookRows = [];

    const result = await createReview(buildForm(validFields));

    expect(result?.error).toMatch(/Buch/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("requires a title and a body", async () => {
    const noTitle = await createReview(
      buildForm({ ...validFields, title: "   " }),
    );
    expect(noTitle?.error).toMatch(/Titel/);

    const noBody = await createReview(
      buildForm({ ...validFields, content: "" }),
    );
    expect(noBody?.error).toMatch(/Rezensionstext/);

    expect(dbMock.transaction).not.toHaveBeenCalled();
  });
});
