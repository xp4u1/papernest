import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatEventDay,
  parseAuthorIds,
  parseEventDate,
} from "./events";

describe("parseEventDate", () => {
  it("reads a datetime-local value as Berlin time", () => {
    // 19:30 in Berlin in December (UTC+1) is 18:30 UTC
    expect(parseEventDate("2026-12-20T19:30")?.toISOString()).toBe(
      "2026-12-20T18:30:00.000Z",
    );
  });

  it("returns null for empty or invalid values", () => {
    expect(parseEventDate("")).toBeNull();
    expect(parseEventDate(undefined)).toBeNull();
    expect(parseEventDate(null)).toBeNull();
    expect(parseEventDate("not a date")).toBeNull();
    expect(parseEventDate("2026-13-45T10:00")).toBeNull();
  });
});

describe("formatEventDate", () => {
  it("formats the date in German, in Berlin time", () => {
    expect(formatEventDate(new Date("2026-12-20T18:30:00.000Z"))).toBe(
      "20.12.2026, 19:30 Uhr",
    );
  });
});

describe("formatEventDay", () => {
  it("formats only the date, in Berlin time", () => {
    expect(formatEventDay(new Date("2026-12-20T18:30:00.000Z"))).toBe(
      "20.12.2026",
    );
  });
});

describe("parseAuthorIds", () => {
  it("keeps distinct positive integers in order", () => {
    expect(parseAuthorIds(["3", "1", "3", "2"])).toEqual([3, 1, 2]);
  });

  it("drops values that are not positive integers", () => {
    expect(parseAuthorIds(["abc", "", "0", "-4", "2.5", "7"])).toEqual([7]);
  });

  it("returns an empty list when nothing is valid", () => {
    expect(parseAuthorIds([])).toEqual([]);
  });
});
