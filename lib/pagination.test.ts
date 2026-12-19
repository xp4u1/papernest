import { describe, expect, it } from "vitest";

import {
  MAX_PAGE,
  clampPage,
  firstParam,
  hasNextPage,
  parsePage,
  takePage,
} from "./pagination";

describe("firstParam", () => {
  it("returns the first value of a repeated param", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam("a")).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });
});

describe("parsePage", () => {
  it("defaults to page 1 for missing or invalid values", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-3")).toBe(1);
  });

  it("clamps to MAX_PAGE", () => {
    expect(parsePage("999")).toBe(MAX_PAGE);
    expect(clampPage(0)).toBe(1);
  });
});

describe("takePage", () => {
  it("reports a next page only when more rows than limit came back", () => {
    expect(takePage([1, 2, 3], 2)).toEqual({ items: [1, 2], hasMore: true });
    expect(takePage([1, 2], 2)).toEqual({ items: [1, 2], hasMore: false });
  });
});

describe("hasNextPage", () => {
  it("shows the link only when more rows exist and the page is below MAX_PAGE", () => {
    expect(hasNextPage(1, true)).toBe(true);
    expect(hasNextPage(MAX_PAGE - 1, true)).toBe(true);
    expect(hasNextPage(1, false)).toBe(false);
  });

  it("hides the link on the last page even when more rows exist", () => {
    expect(hasNextPage(MAX_PAGE, true)).toBe(false);
  });
});
