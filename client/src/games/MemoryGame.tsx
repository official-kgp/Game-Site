import { useEffect, useRef, useState } from "react";
import { Brain, Cpu, Globe2, LoaderCircle, RotateCcw, Swords, Trophy, UserRound, WifiOff } from "lucide-react";
import GameFrame from "./GameFrame";
import { loadGameCore, randomSeed, type MemoryEngine } from "./engine";

const CARD_FACES = ["🌿", "🦊", "🌙", "🎋", "🪭", "⛩️", "🍡", "🌸", "🦉", "🎐"];
const CARD_LABELS = ["若葉", "きつね", "月", "竹", "扇", "社", "だんご", "桜", "ふくろう", "風鈴"];
const PAIR_COUNT = 10;
const STREAK_STORAGE_KEY = "kgp-memory-win-streak-v1";
type Mode = "cpu" | "online";
type OnlineStatus = "idle" | "connecting" | "searching" | "playing" | "finished" | "error";

type ServerMessage = {
  type: string;
  message?: string;
  player?: number;
  matchId?: string;
  cardCount?: number;
  currentPlayer?: number;
  index?: number;
  faceId?: number;
  outcome?: number;
  indices?: number[];
  matchedPairs?: number;
  turns?: number;
  status?: string;
  reason?: string;
  scores?: [number, number];
  winner?: number | null;
  playerNames?: [string, string];
};

function faceLabel(face: number | null) {
  return face === null ? "" : CARD_FACES[face] ?? "✦";
}

export default function MemoryGame() {
  const engineRef = useRef<MemoryEngine | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const mySeatRef = useRef<number | null>(null);
  const cpuTimerRef = useRef<number | null>(null);
  const resolveTimerRef = useRef<number | null>(null);
  const [mode, setMode] = useState<Mode>("cpu");
  const [difficulty, setDifficulty] = useState(2);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState("");
  const [faces, setFaces] = useState<number[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [turns, setTurns] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cpuThinking, setCpuThinking] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus>("idle");
  const [mySeat, setMySeat] = useState<number | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [onlineMessage, setOnlineMessage] = useState("");
  const [onlineWinner, setOnlineWinner] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [playerNames, setPlayerNames] = useState<[string, string]>(["", ""]);
  const [winStreak, setWinStreak] = useState(0);
  const [streakError, setStreakError] = useState("");
  const [resultOverlay, setResultOverlay] = useState<"win" | "lose" | "draw" | null>(null);
  const resultProcessedRef = useRef(false);

  const syncLocalEngine = (engine: MemoryEngine) => {
    const nextFaces = Array.from({ length: engine.getCardCount() }, (_, index) => engine.getCard(index));
    const nextMatched = Array.from({ length: engine.getCardCount() }, (_, index) => index).filter(index => engine.isCardMatched(index));
    setFaces(nextFaces);
    setMatched(nextMatched);
    setTurns(engine.getTurns());
    setCurrentPlayer(engine.getCurrentPlayer());
  };

  const clearTimers = () => {
    if (cpuTimerRef.current !== null) window.clearTimeout(cpuTimerRef.current);
    if (resolveTimerRef.current !== null) window.clearTimeout(resolveTimerRef.current);
    cpuTimerRef.current = null;
    resolveTimerRef.current = null;
  };

  const initializeCpu = async (level = difficulty) => {
    clearTimers();
    const core = await loadGameCore();
    const engine = new core.MemoryGame(randomSeed(), PAIR_COUNT, level);
    engineRef.current = engine;
    syncLocalEngine(engine);
    setOpen([]);
    setBusy(false);
    setCpuThinking(false);
    setScores([0, 0]);
    setEngineReady(true);
  };

  useEffect(() => {
    let mounted = true;
    loadGameCore().then(() => {
      if (!mounted) return;
      setEngineReady(true);
      void initializeCpu(difficulty);
    }).catch(error => {
      if (mounted) setEngineError(error instanceof Error ? error.message : "ゲームエンジンを読み込めませんでした。");
    });
    return () => {
      mounted = false;
      clearTimers();
      socketRef.current?.close();
    };
  }, []);

  useEffect(() => {
    try {
      const stored = Number(localStorage.getItem(STREAK_STORAGE_KEY) ?? "0");
      if (Number.isSafeInteger(stored) && stored >= 0) setWinStreak(stored);
    } catch {
      setStreakError("このブラウザでは連勝数を保存できません。");
    }
  }, []);

  const runCpuTurn = () => {
    const engine = engineRef.current;
    if (!engine || engine.isComplete() || engine.getCurrentPlayer() !== 1) return;
    setCpuThinking(true);
    cpuTimerRef.current = window.setTimeout(() => {
      const first = engine.cpuChoose();
      if (first < 0 || engine.choose(1, first) < 0) {
        setCpuThinking(false);
        return;
      }
      setOpen([first]);
      syncLocalEngine(engine);
      cpuTimerRef.current = window.setTimeout(() => {
        const second = engine.cpuChoose();
        if (second < 0) {
          setCpuThinking(false);
          return;
        }
        const outcome = engine.choose(1, second);
        if (outcome < 0) {
          setCpuThinking(false);
          return;
        }
        setOpen(outcome === 3 ? [first, second] : []);
        syncLocalEngine(engine);
        setCpuThinking(false);

        if (outcome === 3) {
          resolveTimerRef.current = window.setTimeout(() => {
            engine.resolve();
            setOpen([]);
            syncLocalEngine(engine);
            setBusy(false);
          }, 950);
        } else if (outcome === 2 || outcome === 4) {
          setScores(value => [value[0], value[1] + 1]);
          setBusy(false);
          if (!engine.isComplete()) cpuTimerRef.current = window.setTimeout(runCpuTurn, 650);
        }
      }, 620);
    }, 520);
  };

  const chooseCpuCard = (index: number) => {
    const engine = engineRef.current;
    if (!engine || busy || cpuThinking || currentPlayer !== 0 || engine.isComplete()) return;
    const outcome = engine.choose(0, index);
    if (outcome < 0) return;
    if (outcome === 1) {
      setOpen([index]);
      return;
    }
    if (outcome === 3) {
      setOpen([engine.getFirstOpenCard(), index]);
      setBusy(true);
      syncLocalEngine(engine);
      resolveTimerRef.current = window.setTimeout(() => {
        engine.resolve();
        setOpen([]);
        syncLocalEngine(engine);
        setBusy(false);
        runCpuTurn();
      }, 950);
      return;
    }
    setOpen([]);
    syncLocalEngine(engine);
    setScores(value => [value[0] + 1, value[1]]);
    if (outcome === 4) setBusy(false);
  };

  const closeOnline = () => {
    socketRef.current?.close();
    socketRef.current = null;
  };

  const startOnline = () => {
    if (onlineStatus === "searching") {
      socketRef.current?.send(JSON.stringify({ type: "cancel" }));
      closeOnline();
      setOnlineStatus("idle");
      setOnlineMessage("マッチングをキャンセルしました。");
      return;
    }
    const name = displayName.trim();
    if (!name) {
      setOnlineMessage("オンライン対戦に参加するには表示名を入力してください。");
      return;
    }
    closeOnline();
    setOnlineStatus("connecting");
    setOnlineMessage("対戦サーバーに接続しています…");
    setFaces([]);
    setOpen([]);
    setMatched([]);
    setTurns(0);
    setScores([0, 0]);
    setMySeat(null);
    mySeatRef.current = null;
    setOnlineWinner(null);
    setPlayerNames(["", ""]);

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(`${protocol}//${window.location.host}/api/games/memory/ws`);
    socketRef.current = socket;
    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "queue", name }));
      setOnlineStatus("searching");
      setOnlineMessage("対戦相手を探しています。マッチしたら自動でゲームが始まります。");
    };
    socket.onmessage = event => {
      let message: ServerMessage;
      try { message = JSON.parse(String(event.data)) as ServerMessage; }
      catch { return; }

      if (message.type === "queue-status") {
        if (message.status === "searching") setOnlineStatus("searching");
        if (message.status === "cancelled") setOnlineStatus("idle");
      } else if (message.type === "matched") {
        setMySeat(message.player ?? null);
        mySeatRef.current = message.player ?? null;
        setOnlineWinner(null);
        setCurrentPlayer(message.currentPlayer ?? 0);
        setPlayerNames(message.playerNames ?? ["PLAYER 1", "PLAYER 2"]);
        setFaces(Array.from({ length: message.cardCount ?? PAIR_COUNT * 2 }, () => -1));
        setMatched([]);
        setOpen([]);
        setTurns(0);
        setScores([0, 0]);
        setOnlineStatus("playing");
        setOnlineMessage("マッチング成立！あなたの番になるまで少し待とう。");
      } else if (message.type === "reveal" && typeof message.index === "number" && typeof message.faceId === "number") {
        setFaces(old => { const next = [...old]; next[message.index!] = message.faceId!; return next; });
        setOpen(old => old.includes(message.index!) ? old : [...old, message.index!]);
        if (message.outcome === 2 || message.outcome === 3 || message.outcome === 4) setTurns(message.turns ?? (turns + 1));
        setBusy(message.outcome === 2 || message.outcome === 3 || message.outcome === 4);
      } else if (message.type === "pair-found" && message.indices) {
        setMatched(old => [...new Set([...old, ...message.indices!])]);
        setOpen(old => old.filter(index => !message.indices!.includes(index)));
        setTurns(message.turns ?? turns);
        setBusy(true);
        if (message.scores) setScores([message.scores[0] ?? 0, message.scores[1] ?? 0]);
        else setScores(old => {
          const next: [number, number] = [...old];
          if (message.player === 0 || message.player === 1) next[message.player]++;
          return next;
        });
      } else if (message.type === "pair-missed") {
        setTurns(message.turns ?? turns);
        setBusy(true);
      } else if (message.type === "hide" && message.indices) {
        setOpen(old => old.filter(index => !message.indices!.includes(index)));
        setBusy(true);
      } else if (message.type === "turn") {
        setCurrentPlayer(message.player ?? 0);
        setBusy(false);
        setOnlineMessage(message.player === mySeatRef.current ? "あなたの番です。2枚のカードをめくってみよう。" : "対戦相手が考えています…");
      } else if (message.type === "match-ended") {
        setOnlineStatus("finished");
        setBusy(false);
        if (message.scores) setScores([message.scores[0] ?? 0, message.scores[1] ?? 0]);
        setOnlineWinner(typeof message.winner === "number" ? message.winner : null);
        setOnlineMessage(
          message.reason === "completed" ? "対戦終了！結果を確認しよう。"
            : message.reason === "timeout" ? "制限時間になりました。対戦が終了しました。"
            : message.reason === "opponent-disconnected" ? "対戦相手が切断したため、あなたの勝利です。"
            : "対戦が終了しました。"
        );
      } else if (message.type === "opponent-left") {
        setOnlineStatus("finished");
        setOnlineMessage("対戦相手が切断しました。もう一度マッチングできます。");
        setOnlineWinner(mySeatRef.current);
        setBusy(false);
      } else if (message.type === "move-rejected") {
        setBusy(false);
        setOnlineMessage("そのカードは選択できません。");
      } else if (message.type === "error") {
        setOnlineStatus("error");
        setOnlineMessage(message.message ?? "通信エラーが発生しました。");
      }
    };
    socket.onerror = () => {
      setOnlineStatus("error");
      setOnlineMessage("対戦サーバーに接続できませんでした。");
    };
    socket.onclose = () => {
      if (socketRef.current === socket) {
        socketRef.current = null;
        setOnlineStatus("error");
        setOnlineMessage("サーバーとの接続が切れました。");
        setBusy(false);
      }
    };
  };

  const chooseOnlineCard = (index: number) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN || busy || onlineStatus !== "playing" || currentPlayer !== mySeat || matched.includes(index) || open.includes(index)) return;
    setBusy(true);
    socket.send(JSON.stringify({ type: "move", index }));
  };

  const changeMode = (next: Mode) => {
    if (next === mode) return;
    clearTimers();
    closeOnline();
    setMode(next);
    setBusy(false);
    setCpuThinking(false);
    setOnlineStatus("idle");
    setOnlineMessage("");
    mySeatRef.current = null;
    setMySeat(null);
    setOnlineWinner(null);
    if (next === "cpu") void initializeCpu();
    else {
      setFaces([]);
      setMatched([]);
      setOpen([]);
      setScores([0, 0]);
      setTurns(0);
    }
  };

  const resetCpu = () => {
    void initializeCpu();
  };

  const isOnline = mode === "online";
  const complete = isOnline ? onlineStatus === "finished" : engineRef.current?.isComplete() ?? false;
  const active = isOnline ? currentPlayer === mySeat : currentPlayer === 0;
  const ownScore = isOnline && mySeat !== null ? scores[mySeat] : scores[0];
  const rivalScore = isOnline && mySeat !== null ? scores[1 - mySeat] : scores[1];
  const onlineDraw = onlineWinner === null;
  const onlineWon = onlineWinner !== null && onlineWinner === mySeat;
  const shownFaces = faces.length ? faces : Array.from({ length: PAIR_COUNT * 2 }, () => -1);

  useEffect(() => {
    if (!complete) {
      resultProcessedRef.current = false;
      return;
    }
    if (resultProcessedRef.current || (isOnline && mySeat === null)) return;
    resultProcessedRef.current = true;
    const didWin = isOnline ? onlineWinner !== null && onlineWinner === mySeat : ownScore > rivalScore;
    const didDraw = isOnline ? onlineWinner === null : ownScore === rivalScore;
    setResultOverlay(didDraw ? "draw" : didWin ? "win" : "lose");
    const nextStreak = didWin ? winStreak + 1 : 0;
    setWinStreak(nextStreak);
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, String(nextStreak));
      setStreakError("");
    } catch {
      setStreakError("このブラウザでは連勝数を保存できません。");
    }
  }, [complete, isOnline, mySeat, onlineWinner, ownScore, rivalScore, winStreak]);

  return (
    <GameFrame title="ホロメン神経衰弱" kicker="MEMORY · PLAY TOGETHER" description="カードの場所を覚えて、ペアをそろえよう。風真いろはとのCPU戦も、見知らぬ誰かとのオンライン対戦も。">
      <div className="memory-game">
        <div className="memory-mode-bar">
          <div className="memory-mode-tabs">
            <button className={!isOnline ? "active" : ""} onClick={() => changeMode("cpu")}><Cpu size={16}/> CPU対戦</button>
            <button className={isOnline ? "active" : ""} onClick={() => changeMode("online")}><Globe2 size={16}/> オンライン対戦</button>
          </div>
          {!isOnline && <label className="memory-difficulty">CPUの強さ<select value={difficulty} onChange={event => { const value = Number(event.target.value); setDifficulty(value); void initializeCpu(value); }}><option value={1}>見習い</option><option value={2}>つよつよ</option><option value={3}>用心棒級</option></select></label>}
          {isOnline && <label className="memory-display-name">対戦で表示する名前（必須）
            <input value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={24} autoComplete="nickname" disabled={["connecting", "searching", "playing"].includes(onlineStatus)}/>
          </label>}
          <span className="memory-streak"><Trophy size={15}/> 現在 <strong>{winStreak}連勝</strong></span>
        </div>

        <div className="memory-arena">
          <div className="memory-opponents">
            <div className={`memory-player-card ${!isOnline && currentPlayer === 0 ? "turn-active" : ""} ${isOnline && mySeat === 0 && currentPlayer === 0 ? "turn-active" : ""}`}>
              <div className="memory-player-avatar player-you"><UserRound size={22}/></div>
              <div><span>PLAYER 1</span><strong>{isOnline ? playerNames[0] || "PLAYER 1" : "あなた"}</strong></div>
              <b>{scores[0]} <small>ペア</small></b>
            </div>
            <div className="memory-vs">VS</div>
            <div className={`memory-player-card ${!isOnline && currentPlayer === 1 ? "turn-active" : ""} ${isOnline && mySeat === 0 && currentPlayer === 1 ? "turn-active" : ""}`}>
              <div className="memory-player-avatar player-rival">{isOnline ? <Globe2 size={22}/> : <img src="https://img.suiten.site/Image/kazamaIroha-youtube.jpg" alt="風真いろは" referrerPolicy="no-referrer" />}</div>
              <div><span>PLAYER 2</span><strong>{isOnline ? playerNames[1] || "PLAYER 2" : "風真いろは"}</strong></div>
              <b>{scores[1]} <small>ペア</small></b>
            </div>
          </div>

          <div className="memory-board-wrap">
            <div className="memory-board-head"><div><span>MEMORY MATCH</span><strong>{isOnline ? "ONLINE DUEL" : "CPU CHALLENGE"}</strong></div><div><span>TURN</span><strong>{turns.toString().padStart(2, "0")}</strong></div></div>
            <div className="memory-board">
              {shownFaces.map((face, index) => {
                const revealed = open.includes(index) || matched.includes(index);
                return <button key={index} className={`memory-card ${revealed ? "revealed" : ""} ${matched.includes(index) ? "paired" : ""}`} onClick={() => isOnline ? chooseOnlineCard(index) : chooseCpuCard(index)} disabled={revealed || busy || cpuThinking || complete || (isOnline && (onlineStatus !== "playing" || !active)) || (!isOnline && currentPlayer !== 0)} aria-label={revealed ? "カード " + faceLabel(face) : "裏向きのカード"}>
                  <span className="memory-card-back"><i>✦</i><b>K</b><small>KAZAMA-TAI</small></span>
                  {revealed && <span className="memory-card-face"><b>{faceLabel(face)}</b><small>{face >= 0 ? CARD_LABELS[face] ?? "" : ""}</small></span>}
                </button>;
              })}
            </div>
            {complete && <div className="memory-end"><Trophy size={23}/><div><strong>{isOnline ? onlineDraw ? "DRAW GAME" : onlineWon ? "YOU WIN!" : "NEXT TIME!" : ownScore === rivalScore ? "DRAW GAME" : ownScore > rivalScore ? "YOU WIN!" : "NEXT TIME!"}</strong><span>あなた {ownScore} ペア · 相手 {rivalScore} ペア</span></div><button onClick={() => isOnline ? startOnline() : resetCpu()}><RotateCcw size={15}/> もう一度</button></div>}
            {!isOnline && <p className="memory-turn-message">{cpuThinking ? <><LoaderCircle size={14} className="spin"/> 風真いろはが考えています…</> : currentPlayer === 0 ? "あなたの番です。カードを2枚めくろう！" : "風真いろはの番です。"}</p>}
            {isOnline && <p className="memory-turn-message">{onlineStatus === "playing" ? active ? "あなたの番です。カードを2枚めくろう！" : "対戦相手がカードを選んでいます…" : onlineMessage}</p>}
          </div>

          <div className="memory-footer-stats"><div><Brain size={16}/><span>そろえたペア</span><strong>{matched.length / 2}<small> / {PAIR_COUNT}</small></strong></div><div><Swords size={16}/><span>ターン数</span><strong>{turns}</strong></div><button onClick={() => isOnline ? startOnline() : resetCpu()} disabled={isOnline && onlineStatus === "searching"}><RotateCcw size={15}/> {isOnline ? "再マッチング" : "リセット"}</button></div>
        </div>

        {isOnline && <section className="memory-online-panel">
          {onlineStatus === "idle" || onlineStatus === "error" || onlineStatus === "finished" ? <><div><strong>次の対戦相手を探そう！</strong><p>表示名を入力してから、待機キューで対戦相手を探します。</p>{onlineMessage && <p role="status">{onlineMessage}</p>}</div><button onClick={startOnline} disabled={!displayName.trim()}><Globe2 size={17}/> ランダムマッチを開始</button></> : <><div><strong>{onlineStatus === "searching" ? "対戦相手を検索中…" : onlineStatus === "connecting" ? "接続中…" : "オンライン対戦中"}</strong><p>{onlineMessage}</p></div><button className="subtle" onClick={startOnline} disabled={onlineStatus === "playing"}>{onlineStatus === "searching" ? "検索をキャンセル" : "対戦中"}</button></>}
        </section>}
        {!engineReady && !isOnline && <p className="arcade-loading"><LoaderCircle size={16} className="spin"/> C++ゲームエンジンを準備しています…</p>}
        {engineError && <p className="arcade-error" role="alert">{engineError}</p>}
        {streakError && <p className="arcade-error" role="alert">{streakError}</p>}
        {isOnline && !engineError && <p className="memory-network-note"><WifiOff size={13}/> 表示名は対戦相手にのみ表示され、対戦記録は保存されません。</p>}
      </div>
      {resultOverlay && <div className={`memory-result-overlay result-${resultOverlay}`} role="status" aria-live="assertive" onAnimationEnd={() => setResultOverlay(null)}>
        <strong>{resultOverlay === "win" ? "WIN!" : resultOverlay === "lose" ? "LOOSE..." : "DRAW"}</strong>
        <span>{resultOverlay === "win" ? `${winStreak}連勝中！` : resultOverlay === "lose" ? "次の対戦で巻き返そう" : "引き分け"}</span>
      </div>}
    </GameFrame>
  );
}
