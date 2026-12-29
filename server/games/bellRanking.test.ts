import { describe, expect, it } from "vitest";
import worker, { type D1Statement, type Env } from "../../cloudflare/worker";

type StoredRanking = {
  id: number;
  name: string;
  time_ms: number;
  taps: number;
  created_at: string;
};

class FakeD1 {
  readonly rows: StoredRanking[] = [
    { id: 3, name: "いろは", time_ms: 120_000, taps: 500, created_at: "2026-12-27 00:00:00" },
    { id: 8, name: "かざま", time_ms: 125_000, taps: 480, created_at: "2026-12-27 00:00:00" },
  ];
  query = "";
  inserted: (number | string)[] | null = null;

  prepare(query: string): D1Statement {
    this.query = query;
    const statement = (values: (number | string)[] = []): D1Statement => ({
      bind: (...bound) => statement(bound),
      all: async <T,>() => {
        if (query.includes("WHERE name = ?")) {
          const needle = String(values[0]).toLocaleLowerCase();
          return { results: this.rows.filter(row => row.name.toLocaleLowerCase() === needle).slice(0, 1) as T[] };
        }
        return { results: this.rows.slice(0, Number(values[0] ?? 10)) as T[] };
      },
      run: async () => {
        this.inserted = values;
      },
    });
    return statement();
  }
}

describe("Cloudflare bell ranking Worker", () => {
  it("returns leaderboard entries in the client response shape", async () => {
    const database = new FakeD1();
    const response = await worker.fetch(
      new Request("https://game.official-kgp.com/api/games/bell/rankings?limit=1"),
      { DB: database },
    );

    expect(response.status).toBe(200);
    expect(database.query).toContain("ORDER BY time_ms ASC");
    expect(await response.json()).toEqual({
      rankings: [{ id: 3, name: "いろは", timeMs: 120_000, taps: 500, createdAt: "2026-12-27 00:00:00" }],
    });
  });

  it("rejects an empty name without writing a record", async () => {
    const database = new FakeD1();
    const response = await worker.fetch(
      new Request("https://game.official-kgp.com/api/games/bell/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: " ", timeMs: 10_000, taps: 400 }),
      }),
      { DB: database },
    );

    expect(response.status).toBe(400);
    expect(database.inserted).toBeNull();
  });

  it("rejects a duplicate name and preserves the earlier player's record", async () => {
    const database = new FakeD1();
    const response = await worker.fetch(
      new Request("https://game.official-kgp.com/api/games/bell/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "  いろは  ", timeMs: 65_432, taps: 420 }),
      }),
      { DB: database },
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "NAME_ALREADY_EXISTS" });
    expect(database.inserted).toBeNull();
  });

  it("writes a validated named score with bound parameters", async () => {
    const database = new FakeD1();
    const response = await worker.fetch(
      new Request("https://game.official-kgp.com/api/games/bell/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "  かざま隊  ", timeMs: 65_432, taps: 420 }),
      }),
      { DB: database },
    );

    expect(response.status).toBe(201);
    expect(database.query).toContain("INSERT INTO bell_scores");
    expect(database.inserted).toEqual(["かざま隊", 65_432, 420]);
  });
});
