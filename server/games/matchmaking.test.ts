import { describe, expect, it } from "vitest";
import { normalizeDisplayName } from "./matchmaking";

describe("memory matchmaking display names", () => {
  it("trims names and rejects blank, oversized, or control-character input", () => {
    expect(normalizeDisplayName("  かざま隊  ")).toBe("かざま隊");
    expect(normalizeDisplayName("   ")).toBeNull();
    expect(normalizeDisplayName("あ".repeat(25))).toBeNull();
    expect(normalizeDisplayName("なまえ\n")).toBeNull();
  });
});
