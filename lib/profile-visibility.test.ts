import { describe, expect, it } from "vitest";

import { canViewProfile } from "./profile-visibility-rules";

/** Covers the access rule for public and friends-only profiles. */
describe("canViewProfile", () => {
  it("allows everyone for public profiles", () => {
    expect(
      canViewProfile({ visibility: "public", isOwner: false, isFriend: false }),
    ).toBe(true);
  });

  it("allows the owner for friends-only profiles", () => {
    expect(
      canViewProfile({ visibility: "friends", isOwner: true, isFriend: false }),
    ).toBe(true);
  });

  it("allows accepted friends for friends-only profiles", () => {
    expect(
      canViewProfile({ visibility: "friends", isOwner: false, isFriend: true }),
    ).toBe(true);
  });

  it("hides friends-only profiles from strangers and logged-out visitors", () => {
    expect(
      canViewProfile({
        visibility: "friends",
        isOwner: false,
        isFriend: false,
      }),
    ).toBe(false);
  });
});
