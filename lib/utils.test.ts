import { describe, expect, it } from "vitest";

import { isValidISBN, openlibraryCoverUrl } from "./utils";

describe("utils.ts", () => {
  describe("isValidISBN", () => {
    it("validates valid ISBN-10", () => {
      expect(isValidISBN("0451524934")).toBe(true);
    });

    it("validates valid ISBN-13", () => {
      expect(isValidISBN("9780451524935")).toBe(true);
    });

    it("rejects ISBN with hyphens", () => {
      expect(isValidISBN("0-451-52493-4")).toBe(false);
    });

    it("rejects ISBN with spaces", () => {
      expect(isValidISBN("0 451 52493 4")).toBe(false);
    });

    it("rejects short ISBN", () => {
      expect(isValidISBN("045152")).toBe(false);
    });

    it("rejects empty string", () => {
      expect(isValidISBN("")).toBe(false);
    });

    it("rejects ISBN with non-digit characters", () => {
      expect(isValidISBN("045152493X")).toBe(false);
    });
  });

  describe("openlibraryCoverUrl", () => {
    it("generates correct small cover URL", () => {
      const url = openlibraryCoverUrl("123456", "S");
      expect(url).toBe("https://covers.openlibrary.org/b/id/123456-S.jpg");
    });

    it("generates correct medium cover URL", () => {
      const url = openlibraryCoverUrl(789012, "M");
      expect(url).toBe("https://covers.openlibrary.org/b/id/789012-M.jpg");
    });

    it("generates correct large cover URL", () => {
      const url = openlibraryCoverUrl("345678", "L");
      expect(url).toBe("https://covers.openlibrary.org/b/id/345678-L.jpg");
    });
  });
});
