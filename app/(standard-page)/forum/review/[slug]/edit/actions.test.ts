import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, txMock, tables, getSessionMock, headersMock, redirectMock } =
  vi.hoisted(() => ({
    dbMock: { select: vi.fn(), transaction: vi.fn() },
    txMock: { update: vi.fn() },
    tables: {
      post: { id: "post.id" },
      review: { id: "review.id" },
    },
    getSessionMock: vi.fn(),
    headersMock: vi.fn(),
    redirectMock: vi.fn(),
  }));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => tables);

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("next/headers", () => ({ headers: headersMock }));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));

// Keep the real field validation; vitest has no "@/" alias configured.
vi.mock("@/lib/reviews", () =>
  vi.importActual("../../../../../../lib/reviews"),
);

vi.mock("drizzle-orm", () => ({
  and: vi.fn(() => "and"),
  eq: vi.fn(() => "eq"),
}));

import { updateReview } from "./actions";

function buildForm(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

const validFields = {
  title: "  Neuer Titel  ",
  content: "Überarbeiteter Text.",
  rating: "2",
};

describe("updateReview", () => {
  let ownReviewRows: { id: number }[];
  let updates: Map<unknown, { set: unknown; where: unknown }>;

  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    ownReviewRows = [{ id: 5 }];
    dbMock.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockImplementation(async () => ownReviewRows),
        }),
      }),
    });

    updates = new Map();
    txMock.update.mockImplementation((table: unknown) => ({
      set: (values: unknown) => ({
        where: (condition: unknown) => {
          updates.set(table, { set: values, where: condition });
          return Promise.resolve(undefined);
        },
      }),
    }));

    dbMock.transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => unknown) => callback(txMock),
    );
  });

  it("updates the post and the review and redirects to the review page", async () => {
    const result = await updateReview(77, buildForm(validFields));

    expect(result).toBeUndefined();
    expect(updates.get(tables.post)?.set).toEqual({
      title: "Neuer Titel",
      content: "Überarbeiteter Text.",
    });
    expect(updates.get(tables.review)?.set).toEqual({
      rating: 2,
      hasSpoiler: false,
    });
    expect(redirectMock).toHaveBeenCalledWith("/forum/review/77");
  });

  it("saves the spoiler flag when the checkbox is ticked", async () => {
    await updateReview(77, buildForm({ ...validFields, spoiler: "on" }));

    expect(updates.get(tables.review)?.set).toEqual({
      rating: 2,
      hasSpoiler: true,
    });
  });

  it("refuses to edit a review the user does not own", async () => {
    ownReviewRows = [];

    const result = await updateReview(77, buildForm(validFields));

    expect(result?.error).toMatch(/nicht gefunden/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("returns an error for unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);

    const result = await updateReview(77, buildForm(validFields));

    expect(result?.error).toMatch(/eingeloggt/);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it("validates the fields before writing anything", async () => {
    const noTitle = await updateReview(
      77,
      buildForm({ ...validFields, title: "   " }),
    );
    expect(noTitle?.error).toMatch(/Titel/);

    const badRating = await updateReview(
      77,
      buildForm({ ...validFields, rating: "9" }),
    );
    expect(badRating?.error).toMatch(/Bewertung/);

    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
