import { describe, expect, it } from "vitest";
import {
  authorFieldsFromRow,
  bookEditorReturnHref,
  isSafeReturnTo,
  parseAuthorForm,
  toAuthorFormValues,
} from "./author-editor";

function formOf(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.append(key, value);
  }
  return formData;
}

describe("author-editor", () => {
  describe("parseAuthorForm", () => {
    it("requires a name", () => {
      expect(parseAuthorForm(formOf({ name: "  " }))).toEqual({
        ok: false,
        error: "Bitte gib einen Namen ein.",
      });
    });

    it("cleans aliases and turns blank fields into null", () => {
      const result = parseAuthorForm(
        formOf({
          name: " Franz Kafka ",
          aliases: "F. Kafka, Kafka, ",
          bio: "",
          birthDate: "1883-07-03",
          deathDate: " ",
        }),
      );
      expect(result).toEqual({
        ok: true,
        fields: {
          name: "Franz Kafka",
          aliases: ["F. Kafka", "Kafka"],
          bio: null,
          birthDate: "1883-07-03",
          deathDate: null,
        },
      });
    });

    it("rejects names that are too long", () => {
      const result = parseAuthorForm(formOf({ name: "x".repeat(201) }));
      expect(result.ok).toBe(false);
    });

    it("rejects overlong dates", () => {
      const result = parseAuthorForm(
        formOf({ name: "A", birthDate: "1".repeat(41) }),
      );
      expect(result).toEqual({
        ok: false,
        error: "Geburtsdatum: höchstens 40 Zeichen.",
      });
    });
  });

  describe("form values", () => {
    const row = {
      id: 1,
      openlibraryKey: null,
      name: "Franz Kafka",
      aliases: ["Kafka"],
      bio: "Schriftsteller",
      birthDate: "1883",
      deathDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it("shows aliases comma-separated and missing values as empty", () => {
      const values = toAuthorFormValues(authorFieldsFromRow(row));
      expect(values).toEqual({
        name: "Franz Kafka",
        aliases: "Kafka",
        bio: "Schriftsteller",
        birthDate: "1883",
        deathDate: "",
      });
    });

    it("returns an empty form for a new author", () => {
      expect(toAuthorFormValues(null)).toEqual({
        name: "",
        aliases: "",
        bio: "",
        birthDate: "",
        deathDate: "",
      });
    });
  });

  describe("isSafeReturnTo", () => {
    it("accepts book editor addresses only", () => {
      expect(isSafeReturnTo("/book/new?isbn=1")).toBe(true);
      expect(isSafeReturnTo("/book/7/edit")).toBe(true);
      expect(isSafeReturnTo("/bookshelf")).toBe(false);
      expect(isSafeReturnTo("//book/7")).toBe(false);
      expect(isSafeReturnTo("https://example.com/book/7")).toBe(false);
    });
  });

  describe("bookEditorReturnHref", () => {
    it("adds the author to the book editor address", () => {
      expect(bookEditorReturnHref("/book/new?isbn=1", 12)).toBe(
        "/book/new?isbn=1&addAuthor=12",
      );
    });

    it("returns null without a safe book editor address", () => {
      expect(bookEditorReturnHref(null, 12)).toBeNull();
      expect(bookEditorReturnHref("https://evil.example", 12)).toBeNull();
    });
  });
});
