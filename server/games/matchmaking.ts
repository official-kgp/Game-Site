import { randomBytes, randomUUID } from "node:crypto";
import type { IncomingMessage, Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { loadServerGameCore } from "./gameEngine";
import type { MemoryEngine } from "../../client/src/games/engine";

const ENDPOINT = "/api/games/memory/ws";
const MAX_MESSAGES_PER_WINDOW = 28;
const MESSAGE_WINDOW_MS = 10_000;
const MISMATCH_REVEAL_MS = 950;
const TURN_TIMEOUT_MS = 45_000;
const MAX_QUEUE_LENGTH = 100;
const MAX_DISPLAY_NAME_LENGTH = 24;

type ClientMeta = {
  id: string;
  displayName: string | null;
  queued: boolean;
  matching: boolean;
  matchId: string | null;
  seat: 0 | 1 | null;
  messageTimes: number[];
};

type ClientSocket = WebSocket & { kgpMeta?: ClientMeta };
type Match = {
  id: string;
  engine: MemoryEngine;
  players: [ClientSocket, ClientSocket];
  scores: [number, number];
  resolutionTimer: ReturnType<typeof setTimeout> | null;
  turnTimer: ReturnType<typeof setTimeout> | null;
};

const waiting: ClientSocket[] = [];
const matches = new Map<string, Match>();
const metadata = new WeakMap<ClientSocket, ClientMeta>();

function send(socket: ClientSocket, payload: Record<string, unknown>) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

function broadcast(match: Match, payload: Record<string, unknown>) {
  for (const player of match.players) send(player, payload);
}

function removeFromQueue(socket: ClientSocket) {
  const index = waiting.indexOf(socket);
  if (index >= 0) waiting.splice(index, 1);
  const meta = metadata.get(socket);
  if (meta) meta.queued = false;
}

function clearMatch(match: Match) {
  if (match.resolutionTimer) clearTimeout(match.resolutionTimer);
  if (match.turnTimer) clearTimeout(match.turnTimer);
  matches.delete(match.id);
  for (const player of match.players) {
    const meta = metadata.get(player);
    if (meta) {
      meta.matchId = null;
      meta.seat = null;
    }
  }
}

function armTurnTimeout(match: Match) {
  if (match.turnTimer) clearTimeout(match.turnTimer);
  match.turnTimer = setTimeout(() => {
    if (!matches.has(match.id)) return;
    const timedOutPlayer = match.engine.getCurrentPlayer();
    finishMatch(match, "timeout", (1 - timedOutPlayer) as 0 | 1);
  }, TURN_TIMEOUT_MS);
}

function finishMatch(match: Match, reason: string, forcedWinner?: 0 | 1) {
  if (!matches.has(match.id)) return;
  const scoreWinner = match.scores[0] === match.scores[1] ? null : match.scores[0] > match.scores[1] ? 0 : 1;
  const winner = forcedWinner === undefined ? scoreWinner : forcedWinner;
  broadcast(match, { type: "match-ended", reason, scores: match.scores, winner });
  clearMatch(match);
}

function allowOrigin(request: IncomingMessage): boolean {
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

function canSendMessage(meta: ClientMeta): boolean {
  const now = Date.now();
  meta.messageTimes = meta.messageTimes.filter(time => now - time < MESSAGE_WINDOW_MS);
  if (meta.messageTimes.length >= MAX_MESSAGES_PER_WINDOW) return false;
  meta.messageTimes.push(now);
  return true;
}

export function normalizeDisplayName(value: unknown): string | null {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/u.test(value)) return null;
  const name = value.trim();
  if (!name || Array.from(name).length > MAX_DISPLAY_NAME_LENGTH) return null;
  return name;
}

function startMatch(a: ClientSocket, b: ClientSocket) {
  const metaA = metadata.get(a);
  const metaB = metadata.get(b);
  if (!metaA?.displayName || !metaB?.displayName) return;
  const playerNames: [string, string] = [metaA.displayName, metaB.displayName];
  metaA.matching = true;
  metaB.matching = true;

  void (async () => {
    try {
      const core = await loadServerGameCore();
      const stillPairable = metaA.matching && metaB.matching;
      const bothConnected = a.readyState === WebSocket.OPEN && b.readyState === WebSocket.OPEN;
      if (!stillPairable || !bothConnected) {
        const survivor = a.readyState === WebSocket.OPEN && metaA.matching ? a
          : b.readyState === WebSocket.OPEN && metaB.matching ? b
          : null;
        metaA.matching = false;
        metaB.matching = false;
        if (survivor) {
          send(survivor, { type: "queue-status", status: "searching", position: 1 });
          enqueue(survivor);
        }
        return;
      }

      const seed = randomBytes(4).readUInt32BE(0);
      const engine = new core.MemoryGame(seed, 10, 2);
      const id = randomUUID();
      const match: Match = { id, engine, players: [a, b], scores: [0, 0], resolutionTimer: null, turnTimer: null };
      matches.set(id, match);
      metaA.queued = false; metaA.matching = false; metaA.matchId = id; metaA.seat = 0;
      metaB.queued = false; metaB.matching = false; metaB.matchId = id; metaB.seat = 1;
      send(a, { type: "matched", player: 0, playerNames, cardCount: engine.getCardCount(), currentPlayer: engine.getCurrentPlayer() });
      send(b, { type: "matched", player: 1, playerNames, cardCount: engine.getCardCount(), currentPlayer: engine.getCurrentPlayer() });
      armTurnTimeout(match);
    } catch (error) {
      metaA.matching = false;
      metaB.matching = false;
      removeFromQueue(a);
      removeFromQueue(b);
      send(a, { type: "error", message: "対戦エンジンを起動できませんでした。時間をおいて再接続してください。" });
      send(b, { type: "error", message: "対戦エンジンを起動できませんでした。時間をおいて再接続してください。" });
      console.error("[memory-matchmaking] failed to start match", error);
    }
  })();
}

function enqueue(socket: ClientSocket) {
  const meta = metadata.get(socket);
  if (!meta || socket.readyState !== WebSocket.OPEN || meta.matchId || meta.matching) return;
  if (meta.queued) {
    send(socket, { type: "queue-status", status: "searching", position: 1 });
    return;
  }
  if (waiting.length >= MAX_QUEUE_LENGTH) {
    send(socket, { type: "error", message: "現在マッチングが混み合っています。少し待ってからお試しください。" });
    return;
  }

  while (waiting.length > 0) {
    const opponent = waiting.shift()!;
    const opponentMeta = metadata.get(opponent);
    if (!opponentMeta || !opponentMeta.queued || opponent.readyState !== WebSocket.OPEN) continue;
    opponentMeta.queued = false;
    meta.queued = false;
    startMatch(opponent, socket);
    return;
  }

  meta.queued = true;
  waiting.push(socket);
  send(socket, { type: "queue-status", status: "searching", position: 1 });
}

function handleMove(socket: ClientSocket, index: unknown) {
  const meta = metadata.get(socket);
  if (!meta?.matchId || meta.seat === null) return;
  const match = matches.get(meta.matchId);
  if (!match || typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= match.engine.getCardCount()) {
    send(socket, { type: "move-rejected", reason: "invalid-move" });
    return;
  }
  if (match.engine.getCurrentPlayer() !== meta.seat || match.engine.isWaitingResolution()) {
    send(socket, { type: "move-rejected", reason: "not-your-turn" });
    return;
  }

  const firstIndex = match.engine.getFirstOpenCard();
  const outcome = match.engine.choose(meta.seat, index);
  if (outcome < 0) {
    send(socket, { type: "move-rejected", reason: "card-unavailable" });
    return;
  }

  if (match.turnTimer) {
    clearTimeout(match.turnTimer);
    match.turnTimer = null;
  }

  broadcast(match, {
    type: "reveal",
    player: meta.seat,
    index,
    faceId: match.engine.getCard(index),
    outcome,
    turns: match.engine.getTurns(),
  });

  if (outcome === 2 || outcome === 4) {
    match.scores[meta.seat] += 1;
    broadcast(match, {
      type: "pair-found",
      player: meta.seat,
      indices: [firstIndex, index],
      matchedPairs: match.engine.getMatchedPairs(),
      turns: match.engine.getTurns(),
      scores: match.scores,
    });
    if (outcome === 4 || match.engine.isComplete()) {
      finishMatch(match, "completed");
    } else {
      broadcast(match, { type: "turn", player: match.engine.getCurrentPlayer() });
      armTurnTimeout(match);
    }
    return;
  }

  if (outcome === 3) {
    broadcast(match, { type: "pair-missed", indices: [firstIndex, index], turns: match.engine.getTurns() });
    match.resolutionTimer = setTimeout(() => {
      if (!matches.has(match.id)) return;
      match.engine.resolve();
      broadcast(match, { type: "hide", indices: [firstIndex, index] });
      broadcast(match, { type: "turn", player: match.engine.getCurrentPlayer() });
      match.resolutionTimer = null;
      armTurnTimeout(match);
    }, MISMATCH_REVEAL_MS);
  } else if (outcome === 1) {
    armTurnTimeout(match);
  }
}

export function attachMemoryMatchmaking(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });

  server.on("upgrade", (request, socket, head) => {
    let pathname = "";
    try {
      pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    } catch {
      socket.destroy();
      return;
    }
    if (pathname !== ENDPOINT) return;
    if (!allowOrigin(request)) {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, upgraded => {
      wss.emit("connection", upgraded, request);
    });
  });

  wss.on("connection", rawSocket => {
    const socket = rawSocket as ClientSocket;
    const meta: ClientMeta = {
      id: randomUUID(),
      displayName: null,
      queued: false,
      matching: false,
      matchId: null,
      seat: null,
      messageTimes: [],
    };
    metadata.set(socket, meta);
    socket.kgpMeta = meta;
    send(socket, { type: "connected", clientId: meta.id });

    socket.on("message", raw => {
      if (!canSendMessage(meta)) {
        send(socket, { type: "error", message: "操作が多すぎます。少し待ってから再度お試しください。" });
        return;
      }
      const messageText = Array.isArray(raw) ? Buffer.concat(raw).toString("utf8")
        : Buffer.isBuffer(raw) ? raw.toString("utf8")
        : Buffer.from(raw as ArrayBuffer).toString("utf8");
      if (Buffer.byteLength(messageText, "utf8") > 768) return;

      let parsed: unknown;
      try { parsed = JSON.parse(messageText); }
      catch {
        send(socket, { type: "error", message: "メッセージを読み取れませんでした。" });
        return;
      }
      if (!parsed || typeof parsed !== "object") {
        send(socket, { type: "error", message: "メッセージ形式が正しくありません。" });
        return;
      }
      const message = parsed as { type?: unknown; index?: unknown; name?: unknown };

      switch (message.type) {
        case "queue": {
          const displayName = normalizeDisplayName(message.name);
          if (!displayName) {
            send(socket, { type: "error", message: "24文字以内の表示名を入力してください。" });
            break;
          }
          meta.displayName = displayName;
          enqueue(socket);
          break;
        }
        case "cancel":
          if (meta.matchId) {
            send(socket, { type: "error", message: "対戦中はキャンセルできません。" });
            break;
          }
          removeFromQueue(socket);
          meta.matching = false;
          send(socket, { type: "queue-status", status: "cancelled" });
          break;
        case "move":
          handleMove(socket, message.index);
          break;
        case "ping":
          send(socket, { type: "pong" });
          break;
        default:
          send(socket, { type: "error", message: "未対応の操作です。" });
      }
    });

    socket.on("close", () => {
      removeFromQueue(socket);
      if (meta.matchId) {
        const match = matches.get(meta.matchId);
        if (match) {
          const opponentSeat = (1 - (meta.seat ?? 0)) as 0 | 1;
          const opponent = match.players[opponentSeat];
          send(opponent, {
            type: "match-ended",
            reason: "opponent-disconnected",
            scores: match.scores,
            winner: opponentSeat,
          });
          clearMatch(match);
        }
      }
    });

    socket.on("error", error => {
      console.warn("[memory-matchmaking] socket error", error.message);
    });
  });

  return wss;
}
