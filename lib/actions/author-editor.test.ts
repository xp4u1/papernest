import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  txMock,
  getSessionMock,
  headersMock,
  redirectMock,
  isCommunityModMock,
} = vi.hoisted(() => ({
  dbMock: {
    query: { author: { findFirst: vi.fn() } },
    transaction: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
  txMock: {
    query: { author: { findFirst: vi.fn() } },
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
  author: { id: "author.id", name: "author.name", table: "author" },
  editLog: { name: "editLog" },
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("@/lib/community-mod", () => ({
  isCommunityMod: isCommunityModMock,
}));

// Keep the real validation and diff logic; vitest has no "@/" alias configured.
vi.mock("@/lib/author-editor", () => vi.importActual("../author-editor"));
vi.mock("@/lib/book-editor", () => vi.importActual("../book-editor"));
vi.mock("@/lib/book-editor-draft", () =>
  vi.importActual("../book-editor-draft"),
);
vi.mock("@/lib/changelog", () => vi.importActual("../changelog"));

vi.mock("next/headers", () => ({ headers: headersMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("drizzle-orm", () => ({
  eq: vi.fn((column: unknown, value: unknown) => ["eq", column, value]),
  ne: vi.fn((column: unknown, value: unknown) => ["ne", column, value]),
  and: vi.fn((...parts: unknown[]) => ["and", ...parts]),
}));

import { createAuthor, updateAuthor } from "./author-editor";

function buildForm(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

/** Stub for `tx.insert(table).values(...).returning(...)`; logged rows go to `history`. */
function stubInserts(authorId: number, history: unknown[]) {
  txMock.insert.mockImplementation((table: { name?: string }) => ({
    values: (values: unknown) => {
      if (table.name === "editLog") history.push(values);
      return {
        returning: () => Promise.resolve([{ id: authorId }]),
        then: (resolve: (value: unknown) => void) => resolve(undefined),
      };
    },
  }));
}

const storedAuthor = {
  id: 12,
  openlibraryKey: null,
  name: "Franz Kafka",
  aliases: [],
  bio: null,
  birthDate: null,
  deathDate: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("author-editor actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "s1" },
      user: { id: "mod-1" },
    });
    isCommunityModMock.mockResolvedValue(true);
    dbMock.query.author.findFirst.mockResolvedValue(undefined);
    dbMock.transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(txMock),
    );
  });

  it("refuses users who are not community mods", async () => {
    isCommunityModMock.mockResolvedValue(false);
    const result = await createAuthor(buildForm({ name: "Kafka" }));
    expect(result).toEqual({
      error: "Nur Community-Mods können Autoren bearbeiten.",
    });
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it("rejects a name that another author already has", async () => {
    dbMock.query.author.findFirst.mockResolvedValue({ id: 3 });
    const result = await createAuthor(buildForm({ name: "Kafka" }));
    expect(result).toEqual({
      error: "Es gibt bereits einen Autor mit diesem Namen.",
    });
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  describe("createAuthor", () => {
    it("creates the author and logs the creation, then redirects to its edit page", async () => {
      const history: unknown[] = [];
      stubInserts(12, history);

      await createAuthor(buildForm({ name: "Kafka", aliases: "F. Kafka" }));

      expect(history).toEqual([
        {
          authorId: 12,
          userId: "mod-1",
          changes: {
            name: { from: null, to: "Kafka" },
            aliases: { from: null, to: ["F. Kafka"] },
          },
        },
      ]);
      expect(redirectMock).toHaveBeenCalledWith("/author/12/edit");
    });

    it("returns to the book editor with the new author when returnTo is set", async () => {
      stubInserts(12, []);

      await createAuthor(
        buildForm({ name: "Kafka", returnTo: "/book/new?isbn=9780451524935" }),
      );

      expect(redirectMock).toHaveBeenCalledWith(
        "/book/new?isbn=9780451524935&addAuthor=12",
      );
    });

    it("ignores a returnTo address outside the book editor", async () => {
      stubInserts(12, []);

      await createAuthor(
        buildForm({ name: "Kafka", returnTo: "https://evil.example" }),
      );

      expect(redirectMock).toHaveBeenCalledWith("/author/12/edit");
    });
  });

  describe("updateAuthor", () => {
    it("writes the changed fields and logs them", async () => {
      txMock.query.author.findFirst.mockResolvedValue(storedAuthor);
      const setValues = vi.fn();
      txMock.update.mockReturnValue({
        set: (values: unknown) => {
          setValues(values);
          return { where: vi.fn().mockResolvedValue(undefined) };
        },
      });
      const history: unknown[] = [];
      stubInserts(12, history);

      const result = await updateAuthor(
        12,
        buildForm({ name: "Franz Kafka", birthDate: "1883-07-03" }),
      );

      expect(result).toEqual({ success: true });
      expect(setValues).toHaveBeenCalledWith(
        expect.objectContaining({ birthDate: "1883-07-03" }),
      );
      expect(history).toEqual([
        {
          authorId: 12,
          userId: "mod-1",
          changes: { birthDate: { from: null, to: "1883-07-03" } },
        },
      ]);
    });

    it("does not write when nothing changed", async () => {
      txMock.query.author.findFirst.mockResolvedValue(storedAuthor);
      const result = await updateAuthor(12, buildForm({ name: "Franz Kafka" }));

      expect(result).toEqual({ success: true });
      expect(txMock.update).not.toHaveBeenCalled();
      expect(txMock.insert).not.toHaveBeenCalled();
    });

    it("excludes the author itself from the duplicate check", async () => {
      txMock.query.author.findFirst.mockResolvedValue(storedAuthor);
      await updateAuthor(12, buildForm({ name: "Kafka" }));

      expect(dbMock.query.author.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: [
            "and",
            ["eq", "author.name", "Kafka"],
            ["ne", "author.id", 12],
          ],
        }),
      );
    });

    it("reports an unknown author", async () => {
      txMock.query.author.findFirst.mockResolvedValue(undefined);
      const result = await updateAuthor(99, buildForm({ name: "Kafka" }));
      expect(result).toEqual({ error: "Autor nicht gefunden." });
    });
  });
});
