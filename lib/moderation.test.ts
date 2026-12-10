import { describe, expect, it } from "vitest";
import {
  invertChanges,
  revertBlocker,
  sortedNames,
  staleFields,
} from "./moderation";

describe("moderation", () => {
  describe("revertBlocker", () => {
    it("allows reverting a pending or approved update", () => {
      expect(revertBlocker({ kind: "update", status: "pending" })).toBeNull();
      expect(revertBlocker({ kind: "update", status: "approved" })).toBeNull();
    });

    it("refuses to revert an already reverted entry", () => {
      expect(revertBlocker({ kind: "update", status: "reverted" })).toBe(
        "Diese Änderung wurde bereits zurückgesetzt.",
      );
    });

    it("refuses to revert a creation", () => {
      expect(revertBlocker({ kind: "create", status: "approved" })).toBe(
        "Das Anlegen eines Eintrags kann nicht zurückgesetzt werden.",
      );
    });
  });

  describe("staleFields", () => {
    const changes = {
      title: { from: "Alt", to: "Neu" },
      pages: { from: null, to: 300 },
    };

    it("returns null when every changed field still has the edited value", () => {
      expect(staleFields(changes, { title: "Neu", pages: 300 })).toBeNull();
    });

    it("names the fields that were changed again afterwards", () => {
      expect(staleFields(changes, { title: "Anders", pages: 300 })).toEqual([
        "title",
      ]);
    });
  });

  describe("invertChanges", () => {
    it("swaps old and new values", () => {
      expect(invertChanges({ title: { from: "Alt", to: "Neu" } })).toEqual({
        title: { from: "Neu", to: "Alt" },
      });
    });
  });

  describe("sortedNames", () => {
    it("sorts names independent of input order", () => {
      expect(sortedNames(["Max Brod", "Franz Kafka"])).toEqual([
        "Franz Kafka",
        "Max Brod",
      ]);
    });
  });
});
