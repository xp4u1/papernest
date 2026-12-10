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
  isCommunityModMock,
} = vi.hoisted(() => ({
  dbMock: { transaction: vi.fn() },
  txMock: { select: vi.fn(), insert: vi.fn() },
  tables: {
    author: { name: "author" },
    event: { name: "event" },
    eventAuthor: { name: "eventAuthor" },
    post: { name: "post" },
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  createForumActivityMock: vi.fn(),
  addXpMock: vi.fn(),
  isCommunityModMock: vi.fn(),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => tables);

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

// Keep the real parsing helpers; vitest has no "@/" alias configured.
vi.mock("@/lib/events", () => vi.importActual("../../../../../lib/events"));

vi.mock("@/lib/community-mod", () => ({
  isCommunityMod: isCommunityModMock,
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

vi.mock("drizzle-orm", () => ({ inArray: vi.fn(() => "in-array") }));

import { createEvent } from "./actions";

function buildForm(fields: Record<string, string | string[]>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      formData.append(key, item);
    }
  }
  return formData;
}

const validFields = {
  title: "  Buchmesse-Lesung  ",
  content: "Kommt vorbei!",
  location: "Halle 4.1",
  startsAt: "2026-12-20T19:30",
};

describe("createEvent", () => {
  let existingAuthorIds: number[];
  let inserted: Map<unknown, unknown>;

  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "mod-id" },
    });
    isCommunityModMock.mockResolvedValue(true);
    createForumActivityMock.mockResolvedValue(undefined);

    existingAuthorIds = [1, 2];
    txMock.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi
          .fn()
          .mockImplementation(async () =>
            existingAuthorIds.map((id) => ({ id })),
          ),
      }),
    });

    inserted = new Map();
    txMock.insert.mockImplementation((table: unknown) => ({
      values: (rows: unknown) => {
        inserted.set(table, rows);
        const returningRows =
          table === tables.post ? [{ id: 55 }] : [{ id: 9 }];
        return {
          returning: vi.fn().mockResolvedValue(returningRows),
          then: (resolve: (value: undefined) => void) => resolve(undefined),
        };
      },
    }));

    dbMock.transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => unknown) => callback(txMock),
    );
  });

  it("creates the post, the event and its author links, then redirects to the event", async () => {
    await createEvent(buildForm({ ...validFields, authorIds: ["1", "2"] }));

    expect(inserted.get(tables.post)).toEqual({
      title: "Buchmesse-Lesung",
      content: "Kommt vorbei!",
      userId: "mod-id",
    });
    expect(inserted.get(tables.event)).toEqual({
      postId: 55,
      location: "Halle 4.1",
      startsAt: new Date("2026-12-20T18:30:00.000Z"),
    });
    expect(inserted.get(tables.eventAuthor)).toEqual([
      { eventId: 9, authorId: 1 },
      { eventId: 9, authorId: 2 },
    ]);
    expect(redirectMock).toHaveBeenCalledWith("/forum/event/55");
    expect(createForumActivityMock).toHaveBeenCalledWith("mod-id", 55, "post");
    expect(addXpMock).toHaveBeenCalledWith("mod-id", 10);
  });

  it("only links authors that exist", async () => {
    existingAuthorIds = [2];

    await createEvent(buildForm({ ...validFields, authorIds: ["2", "999"] }));

    expect(inserted.get(tables.eventAuthor)).toEqual([
      { eventId: 9, authorId: 2 },
    ]);
    expect(redirectMock).toHaveBeenCalledWith("/forum/event/55");
  });

  it("does not link authors when none are given", async () => {
    await createEvent(buildForm(validFields));

    expect(inserted.has(tables.eventAuthor)).toBe(false);
    expect(redirectMock).toHaveBeenCalledWith("/forum/event/55");
  });

  it("does nothing for users who are not community mods", async () => {
    isCommunityModMock.mockResolvedValue(false);

    await createEvent(buildForm(validFields));

    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("does nothing for unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);

    await createEvent(buildForm(validFields));

    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it.each(["title", "content", "location", "startsAt"])(
    "does nothing when %s is missing",
    async (field) => {
      const fields: Record<string, string> = { ...validFields };
      delete fields[field];

      await createEvent(buildForm(fields));

      expect(dbMock.transaction).not.toHaveBeenCalled();
      expect(redirectMock).not.toHaveBeenCalled();
    },
  );

  it("does nothing when the date cannot be parsed", async () => {
    await createEvent(buildForm({ ...validFields, startsAt: "nope" }));

    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
