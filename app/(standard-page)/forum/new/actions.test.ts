import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbMock,
  getSessionMock,
  headersMock,
  redirectMock,
  createForumActivityMock,
  addXpMock,
} = vi.hoisted(() => ({
  dbMock: {
    insert: vi.fn(),
  },
  getSessionMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn(),
  createForumActivityMock: vi.fn(),
  addXpMock: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: dbMock,
}));

vi.mock("@/db/schema", () => ({
  post: { id: 1 },
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/activity", () => ({
  createForumActivity: createForumActivityMock,
}));

vi.mock("@/lib/xp", () => ({
  addXp: addXpMock,
  XP_REWARDS: { forumPost: 10 },
}));

import { createPost } from "./actions";

describe("createPost", () => {
  let valuesMock: ReturnType<typeof vi.fn>;
  let returningMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    valuesMock = vi.fn();
    returningMock = vi.fn().mockResolvedValue([{ id: 123 }]);

    dbMock.insert.mockReturnValue({
      values: valuesMock.mockReturnValue({
        returning: returningMock,
      }),
    });
    createForumActivityMock.mockResolvedValue(undefined);
  });

  it("creates a post with trimmed fields and redirects to the new post", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("title", "  New post  ");
    formData.set("content", "  Post body  ");

    await createPost(formData);

    expect(dbMock.insert).toHaveBeenCalledTimes(1);
    expect(dbMock.insert).toHaveBeenCalledWith({ id: 1 });
    expect(valuesMock).toHaveBeenCalledWith({
      title: "New post",
      content: "Post body",
      userId: "user-id",
    });
    expect(returningMock).toHaveBeenCalledWith({ id: 1 });
    expect(redirectMock).toHaveBeenCalledWith("/forum/123");
    expect(createForumActivityMock).toHaveBeenCalledWith(
      "user-id",
      123,
      "post",
    );
  });

  it("creates a post with a book relation when provided", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("title", "Title");
    formData.set("content", "Content");
    formData.set("book", "42");

    await createPost(formData);

    expect(valuesMock).toHaveBeenCalledWith({
      title: "Title",
      content: "Content",
      userId: "user-id",
      bookId: 42,
    });
    expect(createForumActivityMock).toHaveBeenCalledWith(
      "user-id",
      123,
      "post",
    );
  });

  it("returns an error for unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);

    const formData = new FormData();
    formData.set("title", "Title");
    formData.set("content", "Content");

    const result = await createPost(formData);

    expect(result?.error).toMatch(/eingeloggt/);
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(createForumActivityMock).not.toHaveBeenCalled();
  });

  it("returns an error when the title is missing", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("content", "Content");

    const result = await createPost(formData);

    expect(result).toEqual({ error: "Bitte gib einen Titel ein." });
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(createForumActivityMock).not.toHaveBeenCalled();
  });

  it("returns an error when the content is missing", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("title", "Title");

    const result = await createPost(formData);

    expect(result).toEqual({ error: "Bitte gib einen Beitragstext ein." });
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
