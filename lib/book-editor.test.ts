import { describe, expect, it } from "vitest";
import {
  BookFields,
  bookFieldsFromRow,
  diffBookFields,
  parseBookForm,
  parseList,
  toFormValues,
} from "./book-editor";

function formOf(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.append(key, value);
  }
  return formData;
}

const stored: BookFields = {
  title: "Der Process",
  description: "Ein Roman.",
  series: null,
  seriesPosition: null,
  subjects: ["Roman", "Klassiker"],
  subjectPeople: ["Franz Kafka"],
  subjectPlaces: [],
  subjectTimes: [],
  isbn10: "0451524934",
  isbn13: null,
  publishedDate: "1925",
  pages: 300,
  physicalFormat: "Taschenbuch",
  language: "/languages/ger",
  publishers: ["Verlag A"],
  coverSmallUrl: null,
  coverMediumUrl: "https://covers.example.com/m.jpg",
  coverLargeUrl: null,
};

/** Adds the database-only columns to a field set, as a stored row has them. */
function dbRowOf(fields: BookFields) {
  return {
    ...fields,
    id: 1,
    openlibraryWorkKey: null,
    openlibraryEditionKey: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  } as unknown as Parameters<typeof bookFieldsFromRow>[0];
}

describe("book-editor", () => {
  describe("parseList", () => {
    it("splits on commas, trims and drops duplicates and blanks", () => {
      expect(parseList(" Roman, ,Klassiker,Roman ")).toEqual([
        "Roman",
        "Klassiker",
      ]);
    });

    it("returns an empty list for null", () => {
      expect(parseList(null)).toEqual([]);
    });
  });

  describe("parseBookForm", () => {
    it("requires a title", () => {
      const result = parseBookForm(formOf({ title: "   " }));
      expect(result).toEqual({
        ok: false,
        error: "Bitte gib einen Titel ein.",
      });
    });

    it("turns blank optional fields into null and parses lists and pages", () => {
      const result = parseBookForm(
        formOf({
          title: " Titel ",
          description: "",
          series: "  ",
          subjects: "Roman, Krimi",
          pages: "320",
          publishers: "Verlag A",
        }),
      );
      expect(result).toEqual({
        ok: true,
        fields: expect.objectContaining({
          title: "Titel",
          description: null,
          series: null,
          subjects: ["Roman", "Krimi"],
          pages: 320,
          publishers: ["Verlag A"],
          isbn10: null,
          coverSmallUrl: null,
        }),
      });
    });

    it("parses series positions with a dot or a German decimal comma", () => {
      const parse = (seriesPosition: string) =>
        parseBookForm(
          formOf({ title: "T", series: "Reihe X", seriesPosition }),
        );
      expect(parse("3")).toMatchObject({
        ok: true,
        fields: { seriesPosition: 3 },
      });
      expect(parse("1,5")).toMatchObject({
        ok: true,
        fields: { seriesPosition: 1.5 },
      });
      expect(parse("1.5")).toMatchObject({
        ok: true,
        fields: { seriesPosition: 1.5 },
      });
    });

    it("rejects a series position without a series or with a non-number", () => {
      expect(
        parseBookForm(formOf({ title: "T", seriesPosition: "2" })),
      ).toEqual({
        ok: false,
        error: "Bitte gib eine Reihe an, bevor du eine Position setzt.",
      });
      expect(
        parseBookForm(
          formOf({ title: "T", series: "R", seriesPosition: "zwei" }),
        ),
      ).toMatchObject({ ok: false });
    });

    it("rejects non-integer page counts", () => {
      const result = parseBookForm(formOf({ title: "T", pages: "12,5" }));
      expect(result.ok).toBe(false);
    });

    it("rejects invalid ISBN lengths", () => {
      expect(
        parseBookForm(formOf({ title: "T", isbn10: "978045152493" })).ok,
      ).toBe(false);
      expect(
        parseBookForm(formOf({ title: "T", isbn13: "0451524934" })).ok,
      ).toBe(false);
    });

    it("accepts only https cover links", () => {
      const ok = parseBookForm(
        formOf({ title: "T", coverLargeUrl: "https://example.com/l.jpg" }),
      );
      expect(ok.ok).toBe(true);

      const bad = parseBookForm(
        formOf({ title: "T", coverLargeUrl: "http://example.com/l.jpg" }),
      );
      expect(bad).toEqual({
        ok: false,
        error: "Cover (groß): Bitte gib einen https-Link an.",
      });
    });
  });

  describe("toFormValues", () => {
    it("renders lists comma-separated and missing values as empty strings", () => {
      const values = toFormValues(stored);
      expect(values.subjects).toBe("Roman, Klassiker");
      expect(values.pages).toBe("300");
      expect(values.series).toBe("");
      expect(values.coverMediumUrl).toBe("https://covers.example.com/m.jpg");
    });

    it("shows the series position as text and leaves it empty when missing", () => {
      expect(
        toFormValues({ ...stored, series: "Reihe X", seriesPosition: 1.5 })
          .seriesPosition,
      ).toBe("1.5");
      expect(
        toFormValues({ ...stored, seriesPosition: null }).seriesPosition,
      ).toBe("");
    });

    it("returns an empty form for a new book", () => {
      const values = toFormValues(null);
      expect(values.title).toBe("");
      expect(values.pages).toBe("");
    });
  });

  describe("bookFieldsFromRow", () => {
    it("maps the stored series and its position", () => {
      const fields = bookFieldsFromRow({
        ...dbRowOf(stored),
        series: "Reihe X",
        seriesPosition: 3,
      });
      expect(fields).toMatchObject({ series: "Reihe X", seriesPosition: 3 });
    });
  });

  describe("diffBookFields", () => {
    it("reports a changed series position with its old and new value", () => {
      const changes = diffBookFields(
        { ...stored, series: "Reihe X", seriesPosition: 1 },
        { ...stored, series: "Reihe X", seriesPosition: 1.5 },
      );
      expect(changes).toEqual({ seriesPosition: { from: 1, to: 1.5 } });
    });

    it("returns only the changed fields with old and new values", () => {
      const after = { ...stored, series: "Reihe X", pages: 301 };
      expect(diffBookFields(stored, after)).toEqual({
        series: { from: null, to: "Reihe X" },
        pages: { from: 300, to: 301 },
      });
    });

    it("returns no changes when nothing changed", () => {
      expect(diffBookFields(stored, { ...stored })).toEqual({});
    });

    it("treats array changes by content", () => {
      const after = { ...stored, subjects: ["Roman", "Klassiker", "Krimi"] };
      expect(diffBookFields(stored, after)).toEqual({
        subjects: {
          from: ["Roman", "Klassiker"],
          to: ["Roman", "Klassiker", "Krimi"],
        },
      });
    });

    it("records a new book as changed from null, skipping empty fields", () => {
      const changes = diffBookFields(null, {
        ...stored,
        series: null,
        subjects: [],
      });
      expect(changes.title).toEqual({ from: null, to: "Der Process" });
      expect(changes.series).toBeUndefined();
      expect(changes.subjects).toBeUndefined();
    });
  });
});
