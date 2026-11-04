import { describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/db/schema", () => ({ userXp: {} }));

import { getLevelInfo, xpForNextLevel, xpForPages } from "./xp";

describe("xpForNextLevel", () => {
  it("increases by 50 XP per level", () => {
    expect(xpForNextLevel(1)).toBe(100);
    expect(xpForNextLevel(2)).toBe(150);
    expect(xpForNextLevel(3)).toBe(200);
  });
});

describe("getLevelInfo", () => {
  it("starts at level 1", () => {
    expect(getLevelInfo(0)).toEqual({
      level: 1,
      xpIntoLevel: 0,
      xpForNext: 100,
      totalXP: 0,
    });
  });

  it("stays on level 1 just below the threshold", () => {
    expect(getLevelInfo(99).level).toBe(1);
  });

  it("levels up at exactly the threshold", () => {
    expect(getLevelInfo(100)).toMatchObject({
      level: 2,
      xpIntoLevel: 0,
      xpForNext: 150,
    });
  });

  it("keeps the remaining XP within the level", () => {
    expect(getLevelInfo(300)).toMatchObject({
      level: 3,
      xpIntoLevel: 50,
      xpForNext: 200,
    });
  });
});

describe("xpForPages", () => {
  it("grants nothing below the first boundary", () => {
    expect(xpForPages(0, 9)).toBe(0);
  });

  it("grants XP when crossing a boundary", () => {
    expect(xpForPages(9, 10)).toBe(2);
  });

  it("counts every boundary crossed", () => {
    expect(xpForPages(15, 42)).toBe(6);
  });

  it("grants nothing when moving backwards", () => {
    expect(xpForPages(50, 20)).toBe(0);
  });

  it("grants nothing when the page does not change", () => {
    expect(xpForPages(30, 30)).toBe(0);
  });
});
