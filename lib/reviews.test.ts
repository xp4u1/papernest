import { describe, expect, it } from "vitest";
import { parseRating } from "./reviews";

describe("parseRating", () => {
  it("accepts whole numbers from 1 to 5", () => {
    expect(parseRating("1")).toBe(1);
    expect(parseRating(" 4 ")).toBe(4);
    expect(parseRating("5")).toBe(5);
  });

  it("rejects values outside the range", () => {
    expect(parseRating("0")).toBeNull();
    expect(parseRating("6")).toBeNull();
    expect(parseRating("-2")).toBeNull();
  });

  it("rejects values that are not whole numbers", () => {
    expect(parseRating("3.5")).toBeNull();
    expect(parseRating("abc")).toBeNull();
    expect(parseRating("")).toBeNull();
  });

  it("returns null for missing values", () => {
    expect(parseRating(undefined)).toBeNull();
    expect(parseRating(null)).toBeNull();
  });
});
