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
    select: vi.fn(),
    delete: vi.fn(),
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  isCommunityModMock: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => ({
  book: { id: "book.id", name: "book" },
  editLog: { name: "editLog" },
  author: { id: "author.id", name: "author.name", table: "author" },
  bookAuthor: { name: "bookAuthor" },
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("@/lib/community-mod", () => ({
  isCommunityMod: isCommunityModMock,
}));

// Keep the real editor and parsing logic; vitest has no "@/" alias configured.
vi.mock("@/lib/book-editor", () => vi.importActual("../book-editor"));
vi.mock("@/lib/events", () => vi.importActual("../events"));

vi.mock("next/headers", () => ({ headers: headersMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("drizzle-orm", () => ({
  eq: vi.fn((column: unknown, value: unknown) => ["eq", column, value]),
  inArray: vi.fn((column: unknown, values: unknown) => ["in", column, values]),
}));

import { createBook, updateBook } from "./book-editor";

function buildForm(fields: Record<string, string | string[]>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      formData.append(key, item);
    }
  }
  return formData;
}

const storedRow = {
  id: 7,
  title: "Alt",
  description: null,
  series: null,
  seriesPosition: null,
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
  authors: [] as { author: { name: string } }[],
};

/**
 * Stub for `tx.select(...).from(...).where(...)`, optionally followed by `.limit(...)`.
 * Each call returns the next queued result set.
 */
function queueSelects(...results: unknown[][]) {
  txMock.select.mockImplementation(() => {
    const rows = results.shift() ?? [];
    const where = () =>
      Object.assign(Promise.resolve(rows), {
        limit: () => Promise.resolve(rows),
      });
    return { from: () => ({ where }) };
  });
}

/** Stub for `tx.insert(table).values(...)`, returning the given id for authors. */
function stubInserts(authorId: number, history: unknown[]) {
  txMock.insert.mockImplementation((table: { name?: string }) => ({
    values: (values: unknown) => {
      if (table.name === "editLog") history.push(values);
      return {
        returning: () =>
          Promise.resolve([
            table.name === "author"
              ? { id: authorId }
              : table.name === "book"
                ? { id: 42 }
                : { id: 0 },
          ]),
        then: (resolve: (value: unknown) => void) => resolve(undefined),
      };
    },
  }));
}

describe("book-editor actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "s1" },
      user: { id: "mod-1" },
    });
    isCommunityModMock.mockResolvedValue(true);
    txMock.delete.mockReturnValue({
      where: vi.fn().mockResolvedValue(undefined),
    });
    queueSelects();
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

    it("lets any logged-in user update a book", async () => {
      isCommunityModMock.mockResolvedValue(false);
      txMock.query.book.findFirst.mockResolvedValue(undefined);
      const result = await updateBook(7, buildForm({ title: "T" }));
      // Passed the login check and reached the lookup of the book.
      expect(result).toEqual({ error: "Buch nicht gefunden." });
    });
  });

  describe("createBook", () => {
    it("inserts the book and a history entry, then redirects to it", async () => {
      const history: unknown[] = [];
      stubInserts(5, history);

      await createBook(buildForm({ title: "Neu", subjects: "Krimi" }));

      expect(history).toEqual([
        {
          bookId: 42,
          kind: "create",
          userId: "mod-1",
          changes: expect.objectContaining({
            title: { from: null, to: "Neu" },
          }),
        },
      ]);
      expect(redirectMock).toHaveBeenCalledWith("/book/42");
    });

    it("stores the series and its position in the history", async () => {
      const history: unknown[] = [];
      stubInserts(5, history);

      await createBook(
        buildForm({ title: "Band 2", series: "Reihe X", seriesPosition: "2" }),
      );

      expect(history[0]).toEqual(
        expect.objectContaining({
          changes: expect.objectContaining({
            series: { from: null, to: "Reihe X" },
            seriesPosition: { from: null, to: 2 },
          }),
        }),
      );
    });

    it("creates typed authors and links them to the book", async () => {
      const history: unknown[] = [];
      const bookAuthorValues = vi.fn();
      stubInserts(5, history);
      const baseInsert = txMock.insert.getMockImplementation()!;
      txMock.insert.mockImplementation((table: { name?: string }) =>
        table.name === "bookAuthor"
          ? { values: bookAuthorValues }
          : baseInsert(table),
      );
      // 1st select: name lookup (none), 2nd select: resolve the author ids.
      queueSelects([], [{ id: 5, name: "Franz Kafka" }]);

      await createBook(
        buildForm({ title: "Der Process", newAuthorNames: "Franz Kafka" }),
      );

      expect(bookAuthorValues).toHaveBeenCalledWith([
        { bookId: 42, authorId: 5 },
      ]);
      expect(history[0]).toEqual(
        expect.objectContaining({
          changes: expect.objectContaining({
            authors: { from: null, to: ["Franz Kafka"] },
          }),
        }),
      );
    });

    it("reuses an existing author with the same name instead of creating one", async () => {
      const history: unknown[] = [];
      const authorInsert = vi.fn();
      stubInserts(5, history);
      const baseInsert = txMock.insert.getMockImplementation()!;
      txMock.insert.mockImplementation((table: { name?: string }) =>
        table.name === "author" ? { values: authorInsert } : baseInsert(table),
      );
      queueSelects([{ id: 9 }], [{ id: 9, name: "Franz Kafka" }]);

      await createBook(
        buildForm({ title: "Der Process", newAuthorNames: "Franz Kafka" }),
      );

      expect(authorInsert).not.toHaveBeenCalled();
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
      txMock.update.mockReturnValue({
        set: (values: unknown) => {
          setValues(values);
          return { where: vi.fn().mockResolvedValue(undefined) };
        },
      });
      const history: unknown[] = [];
      stubInserts(5, history);

      await updateBook(
        7,
        buildForm({ title: "Neu", subjects: "Roman", subjectPeople: "Person" }),
      );

      expect(setValues).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Neu", subjects: ["Roman"] }),
      );
      expect(history).toEqual([
        {
          bookId: 7,
          userId: "mod-1",
          changes: { title: { from: "Alt", to: "Neu" } },
        },
      ]);
      expect(redirectMock).toHaveBeenCalledWith("/book/7");
    });

    it("records a changed series position and stores it as a number", async () => {
      txMock.query.book.findFirst.mockResolvedValue({
        ...storedRow,
        series: "Reihe X",
        seriesPosition: 1,
      });
      const setValues = vi.fn();
      txMock.update.mockReturnValue({
        set: (values: unknown) => {
          setValues(values);
          return { where: vi.fn().mockResolvedValue(undefined) };
        },
      });
      const history: unknown[] = [];
      stubInserts(5, history);

      await updateBook(
        7,
        buildForm({ title: "Alt", series: "Reihe X", seriesPosition: "1,5" }),
      );

      expect(setValues).toHaveBeenCalledWith(
        expect.objectContaining({ series: "Reihe X", seriesPosition: 1.5 }),
      );
      expect(history[0]).toEqual(
        expect.objectContaining({
          changes: expect.objectContaining({
            seriesPosition: { from: 1, to: 1.5 },
          }),
        }),
      );
    });

    it("rejects a series position without a series without writing", async () => {
      txMock.query.book.findFirst.mockResolvedValue(storedRow);

      const result = await updateBook(
        7,
        buildForm({ title: "Alt", seriesPosition: "2" }),
      );

      expect(result).toEqual({
        error: "Bitte gib eine Reihe an, bevor du eine Position setzt.",
      });
      expect(dbMock.transaction).not.toHaveBeenCalled();
    });

    it("records author changes with the previous and new names", async () => {
      txMock.query.book.findFirst.mockResolvedValue({
        ...storedRow,
        authors: [{ author: { name: "Franz Kafka" } }],
      });
      const history: unknown[] = [];
      stubInserts(5, history);
      txMock.update.mockReturnValue({
        set: () => ({ where: vi.fn().mockResolvedValue(undefined) }),
      });
      queueSelects([{ id: 9 }], [{ id: 9, name: "Max Brod" }]);

      await updateBook(
        7,
        buildForm({
          title: "Alt",
          subjects: "Roman",
          subjectPeople: "Person",
          newAuthorNames: "Max Brod",
        }),
      );

      expect(history[0]).toEqual({
        bookId: 7,
        userId: "mod-1",
        changes: {
          authors: { from: ["Franz Kafka"], to: ["Max Brod"] },
        },
      });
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
