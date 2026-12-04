import { describe, expect, it } from "vitest";

import { getLevelTitle, LEVEL_TITLES } from "./level-titles";

describe("getLevelTitle", () => {
  it("starts with Bücherküken at level 1", () => {
    expect(getLevelTitle(1).title).toBe("Bücherküken");
  });

  it("keeps the previous title just below a threshold", () => {
    expect(getLevelTitle(4).title).toBe("Bücherküken");
    expect(getLevelTitle(9).title).toBe("Seitenschnupperer");
  });

  it("changes the title exactly at the threshold", () => {
    expect(getLevelTitle(5).title).toBe("Seitenschnupperer");
    expect(getLevelTitle(10).title).toBe("Leseratte");
  });

  it("returns the matching title for every threshold", () => {
    for (const entry of LEVEL_TITLES) {
      expect(getLevelTitle(entry.minLevel)).toEqual(entry);
    }
  });

  it("keeps the dragon title beyond level 50", () => {
    expect(getLevelTitle(50).title).toBe("Bibliotheksdrache");
    expect(getLevelTitle(999).title).toBe("Bibliotheksdrache");
  });

  it("falls back to the first title for levels below 1", () => {
    expect(getLevelTitle(0).title).toBe("Bücherküken");
  });
});

describe("LEVEL_TITLES", () => {
  it("starts at level 1", () => {
    expect(LEVEL_TITLES[0].minLevel).toBe(1);
  });

  it("is sorted ascending by minLevel without duplicates", () => {
    for (let i = 1; i < LEVEL_TITLES.length; i++) {
      expect(LEVEL_TITLES[i].minLevel).toBeGreaterThan(
        LEVEL_TITLES[i - 1].minLevel,
      );
    }
  });
});
