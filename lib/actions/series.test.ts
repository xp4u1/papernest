import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, getSessionMock, headersMock, selectRowsMock, ilikeMock } =
  vi.hoisted(() => ({
    dbMock: { selectDistinct: vi.fn() },
    getSessionMock: vi.fn(),
    headersMock: vi.fn(),
    selectRowsMock: vi.fn(),
    ilikeMock: vi.fn(),
  }));

vi.mock("@/db", () => ({ db: dbMock }));
vi.mock("@/db/schema", () => ({ book: { series: "book.series" } }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: getSessionMock } },
}));
vi.mock("@/lib/search", () => vi.importActual("../search"));
vi.mock("next/headers", () => ({ headers: headersMock }));
vi.mock("drizzle-orm", () => ({
  ilike: ilikeMock,
}));

import { searchSeries } from "./series";

/** Wires the query chain `selectDistinct().from().where().orderBy().limit()`. */
function queueRows(rows: { series: string | null }[]) {
  const limit = vi.fn().mockResolvedValue(rows);
  const orderBy = vi.fn(() => ({ limit }));
  const where = vi.fn(() => ({ orderBy }));
  const from = vi.fn(() => ({ where }));
  dbMock.selectDistinct.mockImplementation(() => {
    selectRowsMock();
    return { from };
  });
  return { where, orderBy, limit };
}

describe("searchSeries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue(new Headers());
    getSessionMock.mockResolvedValue({
      session: { id: "s1" },
      user: { id: "u1" },
    });
    ilikeMock.mockImplementation((column: unknown, pattern: unknown) => [
      "ilike",
      column,
      pattern,
    ]);
  });

  it("returns nothing and does not query for logged-out users", async () => {
    getSessionMock.mockResolvedValue(null);
    queueRows([{ series: "Reihe X" }]);

    expect(await searchSeries("Reihe")).toEqual([]);
    expect(dbMock.selectDistinct).not.toHaveBeenCalled();
  });

  it("returns nothing for a blank query without querying", async () => {
    queueRows([]);

    expect(await searchSeries("   ")).toEqual([]);
    expect(dbMock.selectDistinct).not.toHaveBeenCalled();
  });

  it("searches case-insensitively for the trimmed term", async () => {
    queueRows([]);

    await searchSeries("  reihe ");

    expect(ilikeMock).toHaveBeenCalledWith("book.series", "%reihe%");
  });

  it("escapes LIKE wildcards so they match literally", async () => {
    queueRows([]);

    await searchSeries("100% _x");

    expect(ilikeMock).toHaveBeenCalledWith("book.series", "%100\\% \\_x%");
  });

  it("returns the distinct series names, skipping rows without a name", async () => {
    const chain = queueRows([
      { series: "Reihe X" },
      { series: null },
      { series: "Reihe Y" },
    ]);

    const result = await searchSeries("Reihe");

    expect(result).toEqual(["Reihe X", "Reihe Y"]);
    expect(chain.limit).toHaveBeenCalledWith(8);
    expect(chain.orderBy).toHaveBeenCalledWith("book.series");
  });
});
