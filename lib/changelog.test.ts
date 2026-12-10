import { describe, expect, it } from "vitest";
import { diffFields, formatChangeValue } from "./changelog";

type Sample = { name: string; tags: string[]; pages: number | null };
const names = ["name", "tags", "pages"] as const;

describe("changelog", () => {
  describe("diffFields", () => {
    it("reports only changed fields, comparing arrays by content", () => {
      const before: Sample = { name: "A", tags: ["x"], pages: 1 };
      const after: Sample = { name: "B", tags: ["x"], pages: 1 };
      expect(diffFields(before, after, names)).toEqual({
        name: { from: "A", to: "B" },
      });
    });

    it("reports nothing for equal versions", () => {
      const sample: Sample = { name: "A", tags: ["x"], pages: null };
      expect(diffFields(sample, { ...sample, tags: ["x"] }, names)).toEqual({});
    });

    it("skips empty fields when a record is created", () => {
      const after: Sample = { name: "A", tags: [], pages: null };
      expect(diffFields(null, after, names)).toEqual({
        name: { from: null, to: "A" },
      });
    });
  });

  describe("formatChangeValue", () => {
    it("shows empty values as a dash and lists as comma-separated", () => {
      expect(formatChangeValue(null)).toBe("—");
      expect(formatChangeValue([])).toBe("—");
      expect(formatChangeValue(["Roman", "Krimi"])).toBe("Roman, Krimi");
      expect(formatChangeValue(300)).toBe("300");
    });
  });
});
