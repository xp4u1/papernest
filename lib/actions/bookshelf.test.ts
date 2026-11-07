import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, getSessionMock, setMock } = vi.hoisted(() => ({
  dbMock: {
    query: { bookshelfEntry: { findFirst: vi.fn() } },
    update: vi.fn(),
  },
  getSessionMock: vi.fn(),
  setMock: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));
vi.mock("@/db/schema", () => ({ bookshelfEntry: {} }));
vi.mock("drizzle-orm", () => ({ and: vi.fn(), eq: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));
vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/library", () => ({ populateBookByISBN: vi.fn() }));
vi.mock("@/lib/utils", () => ({ isValidISBN: vi.fn() }));
vi.mock("../activity", () => ({
  createPageActivity: vi.fn(),
  createStatusActivity: vi.fn(),
}));
vi.mock("@/lib/xp", () => ({
  addXp: vi.fn(),
  xpForPages: vi.fn(),
  XP_REWARDS: {},
}));

import { updateOwned } from "./bookshelf";

describe("updateOwned", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionMock.mockResolvedValue({ user: { id: "me" } });
    dbMock.query.bookshelfEntry.findFirst.mockResolvedValue({ id: 1 });
    dbMock.update.mockReturnValue({
      set: setMock.mockReturnValue({ where: vi.fn() }),
    });
  });

  it("rejects unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);
    expect((await updateOwned(1, true)).success).toBe(false);
  });

  it("rejects entries of other users", async () => {
    dbMock.query.bookshelfEntry.findFirst.mockResolvedValue(undefined);
    expect(await updateOwned(1, true)).toEqual({
      success: false,
      error: "Eintrag nicht gefunden",
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it("sets the owned flag", async () => {
    expect(await updateOwned(1, true)).toEqual({ success: true });
    expect(setMock).toHaveBeenCalledWith({ owned: true });
  });
});
