export type BellRanking = {
  id: number;
  name: string;
  timeMs: number;
  taps: number;
  createdAt: string;
};

export type D1Statement = {
  bind(...values: (number | string)[]): D1Statement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};

export type Env = {
  DB: {
    prepare(query: string): D1Statement;
  };
};

type StoredBellRanking = {
  id: number;
  name: string;
  time_ms: number;
  taps: number;
  created_at: string;
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function toRanking(row: StoredBellRanking): BellRanking {
  return {
    id: row.id,
    name: row.name,
    timeMs: row.time_ms,
    taps: row.taps,
    createdAt: row.created_at,
  };
}

async function listRankings(env: Env, limit: number): Promise<BellRanking[]> {
  const result = await env.DB.prepare(
    "SELECT id, name, time_ms, taps, created_at FROM bell_scores ORDER BY time_ms ASC, taps ASC, created_at ASC, id ASC LIMIT ?",
  )
    .bind(limit)
    .all<StoredBellRanking>();
  return result.results.map(toRanking);
}

function parseScore(value: unknown): { name: string; timeMs: number; taps: number } | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.name !== "string" || /[\u0000-\u001f\u007f]/u.test(record.name)) return null;
  const name = record.name.trim();
  if (
    !name
    || Array.from(name).length > 24
    || typeof record.timeMs !== "number"
    || !Number.isSafeInteger(record.timeMs)
    || record.timeMs < 0
    || record.timeMs > 86_400_000
    || typeof record.taps !== "number"
    || !Number.isSafeInteger(record.taps)
    || record.taps < 1
    || record.taps > 10_000
  ) {
    return null;
  }
  return { name, timeMs: record.timeMs, taps: record.taps };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/games/bell/rankings" && request.method === "GET") {
      const requestedLimit = url.searchParams.get("limit");
      const limit = requestedLimit === null ? 10 : Number(requestedLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        return json({ error: "limitは1から50の整数で指定してください。" }, 400);
      }
      try {
        return json({ rankings: await listRankings(env, limit) });
      } catch (error) {
        console.error("[bell-rankings] failed to load rankings", error);
        return json({ error: "ランキングを読み込めませんでした。" }, 500);
      }
    }

    if (url.pathname === "/api/games/bell/scores" && request.method === "POST") {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return json({ error: "送信内容を読み取れませんでした。" }, 400);
      }
      const score = parseScore(body);
      if (!score) return json({ error: "名前または記録の形式が正しくありません。" }, 400);

      try {
        const existing = await env.DB.prepare(
          "SELECT id FROM bell_scores WHERE name = ? COLLATE NOCASE LIMIT 1",
        )
          .bind(score.name)
          .all<{ id: number }>();
        if (existing.results.length > 0) {
          return json({
            error: "その名前は既に登録されています。先に登録した方の記録を優先するため、別の名前をお使いください。",
            code: "NAME_ALREADY_EXISTS",
          }, 409);
        }

        await env.DB.prepare(
          "INSERT INTO bell_scores (name, time_ms, taps) VALUES (?, ?, ?)",
        )
          .bind(score.name, score.timeMs, score.taps)
          .run();
        return json({ saved: true }, 201);
      } catch (error) {
        if (error instanceof Error && /UNIQUE constraint failed: bell_scores\.name/i.test(error.message)) {
          return json({
            error: "その名前は既に登録されています。先に登録した方の記録を優先するため、別の名前をお使いください。",
            code: "NAME_ALREADY_EXISTS",
          }, 409);
        }
        console.error("[bell-rankings] failed to save score", error);
        return json({ error: "記録を保存できませんでした。" }, 500);
      }
    }

    return json({ error: "Not found" }, 404);
  },
};
