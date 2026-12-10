import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  getSessionMock,
  headersMock,
  redirectMock,
  isCommunityModMock,
  insertMock,
  updateMock,
} = vi.hoisted(() => ({
  dbMock: {
    query: { author: { findFirst: vi.fn() } },
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  isCommunityModMock: vi.fn(),
  insertMock: vi.fn(),
  updateMock: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: { ...dbMock, insert: insertMock, update: updateMock },
}));

vi.mock("@/db/schema", () => ({
  author: { id: "author.id", name: "author.name" },
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("@/lib/community-mod", () => ({
  isCommunityMod: isCommunityModMock,
}));

// Keep the real validation; vitest has no "@/" alias configured.
vi.mock("@/lib/author-editor", () => vi.importActual("../author-editor"));
vi.mock("@/lib/book-editor", () => vi.importActual("../book-editor"));
vi.mock("@/lib/book-editor-draft", () =>
  vi.importActual("../book-editor-draft"),
);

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
  });

  it("refuses users who are not community mods", async () => {
    isCommunityModMock.mockResolvedValue(false);
    const result = await createAuthor(buildForm({ name: "Kafka" }));
    expect(result).toEqual({
      error: "Nur Community-Mods können Autoren bearbeiten.",
    });
    expect(insertMock).not.toHaveBeenCalled();
  });

  it("rejects a name that another author already has", async () => {
    dbMock.query.author.findFirst.mockResolvedValue({ id: 3 });
    const result = await createAuthor(buildForm({ name: "Kafka" }));
    expect(result).toEqual({
      error: "Es gibt bereits einen Autor mit diesem Namen.",
    });
    expect(insertMock).not.toHaveBeenCalled();
  });

  it("creates the author and redirects to its edit page", async () => {
    const values = vi.fn();
    insertMock.mockReturnValue({
      values: (value: unknown) => {
        values(value);
        return { returning: () => Promise.resolve([{ id: 12 }]) };
      },
    });

    await createAuthor(buildForm({ name: "Kafka", aliases: "F. Kafka" }));

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Kafka", aliases: ["F. Kafka"] }),
    );
    expect(redirectMock).toHaveBeenCalledWith("/author/12/edit");
  });

  it("returns to the book editor with the new author when returnTo is set", async () => {
    insertMock.mockReturnValue({
      values: () => ({ returning: () => Promise.resolve([{ id: 12 }]) }),
    });

    await createAuthor(
      buildForm({
        name: "Kafka",
        returnTo: "/book/new?isbn=9780451524935",
      }),
    );

    expect(redirectMock).toHaveBeenCalledWith(
      "/book/new?isbn=9780451524935&addAuthor=12",
    );
  });

  it("ignores a returnTo address outside the book editor", async () => {
    insertMock.mockReturnValue({
      values: () => ({ returning: () => Promise.resolve([{ id: 12 }]) }),
    });

    await createAuthor(
      buildForm({ name: "Kafka", returnTo: "https://evil.example" }),
    );

    expect(redirectMock).toHaveBeenCalledWith("/author/12/edit");
  });

  it("excludes the author itself from the duplicate check on update", async () => {
    updateMock.mockReturnValue({
      set: () => ({
        where: () => ({ returning: () => Promise.resolve([{ id: 12 }]) }),
      }),
    });

    const result = await updateAuthor(12, buildForm({ name: "Kafka" }));

    expect(result).toEqual({ success: true });
    expect(dbMock.query.author.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: ["and", ["eq", "author.name", "Kafka"], ["ne", "author.id", 12]],
      }),
    );
  });

  it("reports an unknown author on update", async () => {
    updateMock.mockReturnValue({
      set: () => ({
        where: () => ({ returning: () => Promise.resolve([]) }),
      }),
    });
    const result = await updateAuthor(99, buildForm({ name: "Kafka" }));
    expect(result).toEqual({ error: "Autor nicht gefunden." });
  });
});
