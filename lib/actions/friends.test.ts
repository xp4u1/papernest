import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, getSessionMock, setMock, valuesMock, addXpMock } = vi.hoisted(
  () => ({
    dbMock: {
      query: {
        user: { findFirst: vi.fn() },
        friendship: { findFirst: vi.fn() },
      },
      insert: vi.fn(),
      update: vi.fn(),
    },
    getSessionMock: vi.fn(),
    setMock: vi.fn(),
    valuesMock: vi.fn(),
    addXpMock: vi.fn(),
  }),
);

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/db/schema", () => ({ friendship: {} }));

vi.mock("drizzle-orm", () => ({ and: vi.fn(), eq: vi.fn(), or: vi.fn() }));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

vi.mock("@/lib/xp", () => ({
  addXp: addXpMock,
  XP_REWARDS: { friendAccepted: 10 },
}));

import { acceptFriendRequest, addFriend } from "./friends";

describe("addFriend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionMock.mockResolvedValue({ user: { id: "me" } });
    dbMock.query.user.findFirst.mockResolvedValue({ id: "other" });
    dbMock.query.friendship.findFirst.mockResolvedValue(undefined);
    dbMock.insert.mockReturnValue({ values: valuesMock });
    dbMock.update.mockReturnValue({
      set: setMock.mockReturnValue({ where: vi.fn() }),
    });
  });

  it("rejects unauthenticated users", async () => {
    getSessionMock.mockResolvedValue(null);
    expect((await addFriend("x")).success).toBe(false);
  });

  it("rejects unknown users", async () => {
    dbMock.query.user.findFirst.mockResolvedValue(undefined);
    expect(await addFriend("nobody")).toEqual({
      success: false,
      error: "Nutzer nicht gefunden",
    });
  });

  it("rejects adding yourself", async () => {
    dbMock.query.user.findFirst.mockResolvedValue({ id: "me" });
    expect((await addFriend("me")).success).toBe(false);
    expect(valuesMock).not.toHaveBeenCalled();
  });

  it("rejects duplicates in either direction", async () => {
    dbMock.query.friendship.findFirst.mockResolvedValue({
      id: 1,
      status: "pending",
      requesterId: "me",
      addresseeId: "other",
    });
    expect((await addFriend("other")).success).toBe(false);
    expect(valuesMock).not.toHaveBeenCalled();
  });

  it("accepts a pending request from the other user", async () => {
    dbMock.query.friendship.findFirst.mockResolvedValue({
      id: 1,
      status: "pending",
      requesterId: "other",
      addresseeId: "me",
    });
    expect((await addFriend("other")).success).toBe(true);
    expect(setMock).toHaveBeenCalledWith({ status: "accepted" });
    expect(valuesMock).not.toHaveBeenCalled();
  });

  it("creates a pending request otherwise", async () => {
    expect((await addFriend("other")).success).toBe(true);
    expect(valuesMock).toHaveBeenCalledWith({
      requesterId: "me",
      addresseeId: "other",
    });
  });
});

describe("acceptFriendRequest", () => {
  it("fails when no row matches (not the addressee)", async () => {
    getSessionMock.mockResolvedValue({ user: { id: "me" } });
    dbMock.update.mockReturnValue({
      set: () => ({ where: () => ({ returning: async () => [] }) }),
    });
    expect((await acceptFriendRequest(1)).success).toBe(false);
  });

  it("awards XP to both users", async () => {
    getSessionMock.mockResolvedValue({ user: { id: "me" } });
    dbMock.update.mockReturnValue({
      set: () => ({
        where: () => ({
          returning: async () => [{ id: 1, requesterId: "other" }],
        }),
      }),
    });

    expect((await acceptFriendRequest(1)).success).toBe(true);
    expect(addXpMock).toHaveBeenCalledWith("me", 10);
    expect(addXpMock).toHaveBeenCalledWith("other", 10);
  });
});
