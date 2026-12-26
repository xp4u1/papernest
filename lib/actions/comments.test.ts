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
  comment: {},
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
  XP_REWARDS: { comment: 3 },
}));

import { createComment } from "./comments";

describe("createComment", () => {
  let valuesMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    valuesMock = vi.fn().mockResolvedValue(undefined);
    createForumActivityMock.mockResolvedValue(undefined);

    dbMock.insert.mockReturnValue({
      values: valuesMock,
    });
  });

  it("creates a top-level comment and redirects to the post", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("text", "Great post");
    formData.set("postId", "42");

    await createComment(formData);

    expect(dbMock.insert).toHaveBeenCalledTimes(1);
    expect(dbMock.insert).toHaveBeenCalledWith({});
    expect(valuesMock).toHaveBeenCalledWith({
      content: "Great post",
      postId: 42,
      userId: "user-id",
      parentCommentId: null,
    });
    expect(redirectMock).toHaveBeenCalledWith("/forum/42");
    expect(createForumActivityMock).toHaveBeenCalledWith(
      "user-id",
      42,
      "comment",
    );
  });

  it("ignores a comment whose post id is missing or not a number", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("text", "Great post");
    formData.set("postId", "abc");

    await createComment(formData);

    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("creates a reply with a parent comment id", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("text", "I agree");
    formData.set("postId", "42");
    formData.set("parentCommentId", "7");

    await createComment(formData);

    expect(dbMock.insert).toHaveBeenCalledTimes(1);
    expect(dbMock.insert).toHaveBeenCalledWith({});
    expect(valuesMock).toHaveBeenCalledWith({
      content: "I agree",
      postId: 42,
      userId: "user-id",
      parentCommentId: 7,
    });
    expect(redirectMock).toHaveBeenCalledWith("/forum/42");
    expect(createForumActivityMock).toHaveBeenCalledWith(
      "user-id",
      42,
      "comment",
    );
  });

  it("does nothing for unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);

    const formData = new FormData();
    formData.set("text", "Should not be saved");
    formData.set("postId", "42");

    await createComment(formData);

    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(createForumActivityMock).not.toHaveBeenCalled();
  });

  it("does nothing when comment text is missing", async () => {
    getSessionMock.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    const formData = new FormData();
    formData.set("postId", "42");

    await createComment(formData);

    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(createForumActivityMock).not.toHaveBeenCalled();
  });
});
