import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  txMock,
  getSessionMock,
  headersMock,
  isCommunityModMock,
  updateReturning,
} = vi.hoisted(() => ({
  dbMock: { transaction: vi.fn(), update: vi.fn() },
  txMock: {
    query: {
      editLog: { findFirst: vi.fn() },
      book: { findFirst: vi.fn() },
      author: { findFirst: vi.fn() },
    },
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  isCommunityModMock: vi.fn(),
  updateReturning: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => ({
  author: { id: "author.id", name: "author.name" },
  book: { id: "book.id" },
  bookAuthor: { bookId: "bookAuthor.bookId" },
  editLog: { id: "editLog.id", status: "editLog.status" },
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));
vi.mock("@/lib/community-mod", () => ({ isCommunityMod: isCommunityModMock }));

// Keep the real rules; vitest has no "@/" alias configured.
vi.mock("@/lib/moderation", () => vi.importActual("../moderation"));
vi.mock("@/lib/changelog", () => vi.importActual("../changelog"));
vi.mock("@/lib/author-editor", () => vi.importActual("../author-editor"));
vi.mock("@/lib/book-editor", () => vi.importActual("../book-editor"));

vi.mock("next/headers", () => ({ headers: headersMock }));
vi.mock("drizzle-orm", () => ({
  and: vi.fn((...parts: unknown[]) => ["and", ...parts]),
  eq: vi.fn((column: unknown, value: unknown) => ["eq", column, value]),
  inArray: vi.fn((column: unknown, values: unknown) => ["in", column, values]),
}));

import { approveEdit, revertEdit } from "./moderation";

describe("moderation actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "s1" },
      user: { id: "mod-1" },
    });
    isCommunityModMock.mockResolvedValue(true);
    dbMock.update.mockReturnValue({
      set: () => ({ where: () => ({ returning: updateReturning }) }),
    });
    dbMock.transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(txMock),
    );
  });

  it("refuses users who are not community mods", async () => {
    isCommunityModMock.mockResolvedValue(false);
    expect(await approveEdit(1)).toEqual({
      error: "Nur Community-Mods können Änderungen prüfen.",
    });
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it("only approves entries that are still open", async () => {
    updateReturning.mockResolvedValue([]);
    expect(await approveEdit(1)).toEqual({
      error: "Diese Änderung ist nicht mehr offen.",
    });
  });

  it("approves an open entry", async () => {
    updateReturning.mockResolvedValue([{ id: 1 }]);
    expect(await approveEdit(1)).toEqual({ success: true });
  });

  it("refuses to revert a creation", async () => {
    txMock.query.editLog.findFirst.mockResolvedValue({
      id: 5,
      bookId: 2,
      authorId: null,
      kind: "create",
      status: "approved",
      changes: { title: { from: null, to: "Neu" } },
    });
    expect(await revertEdit(5)).toEqual({
      error: "Das Anlegen eines Eintrags kann nicht zurückgesetzt werden.",
    });
  });

  it("refuses to revert when the record was changed again afterwards", async () => {
    txMock.query.editLog.findFirst.mockResolvedValue({
      id: 6,
      bookId: null,
      authorId: 3,
      kind: "update",
      status: "pending",
      changes: { name: { from: "Alt", to: "Neu" } },
    });
    txMock.query.author.findFirst.mockResolvedValue({
      id: 3,
      name: "Anders",
      aliases: [],
      bio: null,
      birthDate: null,
      deathDate: null,
    });
    expect(await revertEdit(6)).toEqual({
      error:
        "Seit dieser Änderung wurde weiter bearbeitet. Zurücksetzen ist nicht mehr möglich.",
    });
  });
});
