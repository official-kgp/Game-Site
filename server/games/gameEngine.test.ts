import { beforeAll, describe, expect, it } from "vitest";
import { loadServerGameCore } from "./gameEngine";

describe("C++ WebAssembly game core", () => {
  let core: Awaited<ReturnType<typeof loadServerGameCore>>;

  beforeAll(async () => {
    core = await loadServerGameCore();
  });

  it("completes exactly 2027 bell counts and stops accepting taps", () => {
    const bell = new core.BellGame(0x12345678);
    let attempts = 0;

    while (!bell.isComplete() && attempts < 10_000) {
      const bonus = bell.tap();
      expect([1, 5]).toContain(bonus);
      attempts += 1;
    }

    expect(bell.isComplete()).toBe(true);
    expect(bell.getCount()).toBe(2027);
    expect(bell.getTapCount()).toBe(attempts);
    expect(bell.tap()).toBe(0);
    expect(bell.getCount()).toBe(2027);
  });

  it("validates matching turns and rejects selecting the same card twice", () => {
    const memory = new core.MemoryGame(0x24681357, 6, 2);
    const pairs = new Map<number, number[]>();

    for (let index = 0; index < memory.getCardCount(); index += 1) {
      const face = memory.getCard(index);
      const indexes = pairs.get(face) ?? [];
      indexes.push(index);
      pairs.set(face, indexes);
    }

    expect(pairs.size).toBe(6);
    expect(memory.getCardCount()).toBe(12);

    let matched = 0;
    for (const indexes of pairs.values()) {
      expect(indexes).toHaveLength(2);
      expect(memory.choose(0, indexes[0])).toBe(1);
      if (matched === 0) {
        expect(memory.choose(0, indexes[0])).toBe(-1);
      }
      const outcome = memory.choose(0, indexes[1]);
      expect([2, 4]).toContain(outcome);
      matched += 1;
    }

    expect(memory.getMatchedPairs()).toBe(6);
    expect(memory.isComplete()).toBe(true);
  });

  it("creates the requested 10-pair deck for the 4-by-5 board", () => {
    const memory = new core.MemoryGame(0x10293847, 10, 2);
    const faces = new Set<number>();

    expect(memory.getCardCount()).toBe(20);
    expect(memory.getPairCount()).toBe(10);
    for (let index = 0; index < memory.getCardCount(); index += 1) {
      faces.add(memory.getCard(index));
    }
    expect(faces.size).toBe(10);
  });

  it("switches player after a mismatch and rejects an out-of-turn move", () => {
    const memory = new core.MemoryGame(0x13572468, 6, 2);
    let first = -1;
    let different = -1;

    for (let a = 0; a < memory.getCardCount() && first < 0; a += 1) {
      for (let b = a + 1; b < memory.getCardCount(); b += 1) {
        if (memory.getCard(a) !== memory.getCard(b)) {
          first = a;
          different = b;
          break;
        }
      }
    }

    expect(memory.choose(0, first)).toBe(1);
    expect(memory.choose(0, different)).toBe(3);
    expect(memory.isWaitingResolution()).toBe(true);
    expect(memory.choose(0, 2)).toBe(-1);
    expect(memory.resolve()).toBe(1);
    expect(memory.isWaitingResolution()).toBe(false);

    const cpuFirst = memory.cpuChoose();
    expect(cpuFirst).toBeGreaterThanOrEqual(0);
    expect(memory.choose(1, cpuFirst)).toBe(1);
    const cpuSecond = memory.cpuChoose();
    expect(cpuSecond).toBeGreaterThanOrEqual(0);
    expect([2, 3, 4]).toContain(memory.choose(1, cpuSecond));
  });
});
