import { beforeEach, describe, expect, it, vi } from "vitest";

import { isRateLimited } from "./rate-limit";

describe("isRateLimited", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("allows requests under the limit", () => {
    expect(isRateLimited("test-ip")).toBe(false);
  });

  it("blocks after 30 requests in one minute", () => {
    for (let i = 0; i < 30; i++) {
      isRateLimited("flood-ip");
    }
    expect(isRateLimited("flood-ip")).toBe(true);
  });

  it("does not affect other identifiers", () => {
    for (let i = 0; i < 30; i++) {
      isRateLimited("ip-a");
    }
    expect(isRateLimited("ip-b")).toBe(false);
  });

  it("allows requests again after the window expires", () => {
    vi.useFakeTimers();

    for (let i = 0; i < 30; i++) {
      isRateLimited("expire-ip");
    }
    expect(isRateLimited("expire-ip")).toBe(true);

    vi.advanceTimersByTime(60_000);
    expect(isRateLimited("expire-ip")).toBe(false);

    vi.useRealTimers();
  });
});
