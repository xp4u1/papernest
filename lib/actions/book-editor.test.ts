import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  txMock,
  getSessionMock,
  headersMock,
  redirectMock,
  isCommunityModMock,
} = vi.hoisted(() => ({
  dbMock: { transaction: vi.fn() },
  txMock: {
    query: { book: { findFirst: vi.fn() } },
    insert: vi.fn(),
    update: vi.fn(),
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  isCommunityModMock: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => ({
  book: { id: "book.id" },
  bookEdit: { name: "bookEdit" },
}));

// Keep the real editor logic; vitest has no "@/" alias configured.
vi.mock("@/lib/book-editor", () => vi.importActual("../book-editor"));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("@/lib/community-mod", () => ({
  isCommunityMod: isCommunityModMock,
}));

vi.mock("next/headers", () => ({ headers: headersMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("drizzle-orm", () => ({ eq: vi.fn(() => "eq") }));

import { createBook, updateBook } from "./book-editor";

function buildForm(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

const storedRow = {
  id: 7,
  title: "Alt",
  description: null,
  series: null,
  subjects: ["Roman"],
  subjectPeople: ["Person"],
  subjectPlaces: null,
  subjectTimes: null,
  isbn10: null,
  isbn13: null,
  publishedDate: null,
  pages: null,
  physicalFormat: null,
  language: null,
  publishers: [],
  coverSmallUrl: null,
  coverMediumUrl: null,
  coverLargeUrl: null,
  openlibraryWorkKey: "/works/OL1W",
  openlibraryEditionKey: "/books/OL1M",
};

describe("book-editor actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "s1" },
      user: { id: "mod-1" },
    });
    isCommunityModMock.mockResolvedValue(true);
    dbMock.transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(txMock),
    );
  });

  describe("authorization", () => {
    it("refuses users who are not logged in", async () => {
      getSessionMock.mockResolvedValue(null);
      const result = await createBook(buildForm({ title: "T" }));
      expect(result).toEqual({
        error: "Du musst eingeloggt sein, um Bücher zu bearbeiten.",
      });
      expect(dbMock.transaction).not.toHaveBeenCalled();
    });

    it("refuses users who are not community mods", async () => {
      isCommunityModMock.mockResolvedValue(false);
      const result = await updateBook(7, buildForm({ title: "T" }));
      expect(result).toEqual({
        error: "Nur Community-Mods können Bücher bearbeiten.",
      });
      expect(dbMock.transaction).not.toHaveBeenCalled();
    });
  });

  describe("createBook", () => {
    it("inserts the book and a history entry, then redirects to it", async () => {
      const returning = vi.fn().mockResolvedValue([{ id: 42 }]);
      const values = vi.fn(() => ({ returning }));
      const historyValues = vi.fn().mockResolvedValue(undefined);
      txMock.insert
        .mockReturnValueOnce({ values })
        .mockReturnValueOnce({ values: historyValues });

      await createBook(buildForm({ title: "Neu", subjects: "Krimi" }));

      expect(values).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Neu", subjects: ["Krimi"] }),
      );
      expect(historyValues).toHaveBeenCalledWith({
        bookId: 42,
        userId: "mod-1",
        changes: expect.objectContaining({
          title: { from: null, to: "Neu" },
        }),
      });
      expect(redirectMock).toHaveBeenCalledWith("/book/42");
    });

    it("returns a form error for invalid input without writing", async () => {
      const result = await createBook(buildForm({ title: "" }));
      expect(result).toEqual({ error: "Bitte gib einen Titel ein." });
      expect(dbMock.transaction).not.toHaveBeenCalled();
    });

    it("reports duplicate ISBNs as a form error", async () => {
      dbMock.transaction.mockRejectedValue(
        Object.assign(new Error("duplicate"), { code: "23505" }),
      );
      const result = await createBook(buildForm({ title: "T" }));
      expect(result).toEqual({
        error: "Ein Buch mit dieser ISBN existiert bereits.",
      });
    });
  });

  describe("updateBook", () => {
    it("writes only the changed fields and records the change", async () => {
      txMock.query.book.findFirst.mockResolvedValue(storedRow);
      const setValues = vi.fn();
      const where = vi.fn().mockResolvedValue(undefined);
      txMock.update.mockReturnValue({
        set: (values: unknown) => {
          setValues(values);
          return { where };
        },
      });
      const historyValues = vi.fn().mockResolvedValue(undefined);
      txMock.insert.mockReturnValue({ values: historyValues });

      await updateBook(
        7,
        buildForm({ title: "Neu", subjects: "Roman", subjectPeople: "Person" }),
      );

      expect(setValues).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Neu", subjects: ["Roman"] }),
      );
      expect(historyValues).toHaveBeenCalledWith({
        bookId: 7,
        userId: "mod-1",
        changes: { title: { from: "Alt", to: "Neu" } },
      });
      expect(redirectMock).toHaveBeenCalledWith("/book/7");
    });

    it("does not touch the database when nothing changed", async () => {
      txMock.query.book.findFirst.mockResolvedValue(storedRow);
      await updateBook(
        7,
        buildForm({ title: "Alt", subjects: "Roman", subjectPeople: "Person" }),
      );
      expect(txMock.update).not.toHaveBeenCalled();
      expect(txMock.insert).not.toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalledWith("/book/7");
    });

    it("returns an error for an unknown book", async () => {
      txMock.query.book.findFirst.mockResolvedValue(undefined);
      const result = await updateBook(99, buildForm({ title: "T" }));
      expect(result).toEqual({ error: "Buch nicht gefunden." });
    });
  });
});
