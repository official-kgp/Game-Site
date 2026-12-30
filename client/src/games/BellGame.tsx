import { useEffect, useRef, useState } from "react";
import { BellRing, Medal, RotateCcw, Timer, Trophy } from "lucide-react";
import GameFrame from "./GameFrame";
import ThreeBellScene from "./ThreeBellScene";
import { loadGameCore, randomSeed, type BellEngine } from "./engine";

const TARGET = 2027;

type BellRanking = {
  id: number;
  name: string;
  timeMs: number;
  taps: number;
  createdAt: string;
};

async function readRankingResponse(response: Response): Promise<unknown> {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Cloudflare D1ランキングAPIに接続できません。Workerの設定とデプロイを確認してください。");
  }
  try {
    return await response.json();
  } catch {
    throw new Error("ランキングAPIの応答を読み取れませんでした。");
  }
}

async function fetchRankings(): Promise<BellRanking[]> {
  const response = await fetch("/api/games/bell/rankings?limit=10");
  const body = await readRankingResponse(response);
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error
      : "ランキングを読み込めませんでした。";
    throw new Error(message);
  }
  if (!body || typeof body !== "object" || !("rankings" in body) || !Array.isArray(body.rankings)) {
    throw new Error("ランキングの応答形式が正しくありません。");
  }
  return body.rankings.filter((item): item is BellRanking =>
    Boolean(item)
    && typeof item === "object"
    && "id" in item && typeof item.id === "number"
    && "name" in item && typeof item.name === "string"
    && "timeMs" in item && typeof item.timeMs === "number"
    && "taps" in item && typeof item.taps === "number"
    && "createdAt" in item && typeof item.createdAt === "string"
  );
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return minutes > 0 ? `${minutes}:${rest.toFixed(2).padStart(5, "0")}` : `${rest.toFixed(2)}s`;
}

export default function BellGame() {
  const engineRef = useRef<BellEngine | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [engineError, setEngineError] = useState("");
  const [count, setCount] = useState(0);
  const [taps, setTaps] = useState(0);
  const strikeTriggerRef = useRef<(() => void) | null>(null);
  const prepareAudioRef = useRef<(() => void) | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [rankings, setRankings] = useState<BellRanking[]>([]);
  const [rankingName, setRankingName] = useState("");
  const [rankingLoading, setRankingLoading] = useState(true);
  const [rankingSaving, setRankingSaving] = useState(false);
  const [rankingSubmitted, setRankingSubmitted] = useState(false);
  const [rankingError, setRankingError] = useState("");
  const [showSpark, setShowSpark] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    let mounted = true;
    loadGameCore()
      .then((core) => {
        if (!mounted) return;
        engineRef.current = new core.BellGame(randomSeed());
        setReady(true);
      })
      .catch((error) => {
        if (mounted) setEngineError(error instanceof Error ? error.message : "ゲームエンジンを読み込めませんでした。");
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchRankings()
      .then(value => {
        if (active) setRankings(value);
      })
      .catch(error => {
        if (active) setRankingError(error instanceof Error ? error.message : "ランキングを読み込めませんでした。");
      })
      .finally(() => {
        if (active) setRankingLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || startedAtRef.current === null || finished) return;
    const timer = window.setInterval(() => {
      if (startedAtRef.current !== null) setElapsed((performance.now() - startedAtRef.current) / 1000);
    }, 50);
    return () => window.clearInterval(timer);
  }, [ready, finished, taps]);

  const ring = () => {
    const engine = engineRef.current;
    if (!engine || finished) return;
    const now = performance.now();
    if (startedAtRef.current === null) startedAtRef.current = now;
    const bonus = engine.tap();
    setCount(engine.getCount());
    setTaps(engine.getTapCount());
    // Unlock/resume audio directly inside the user gesture; playback itself follows the 3D impact.
    prepareAudioRef.current?.();
    strikeTriggerRef.current?.();
    setShowSpark(bonus > 1);
    if (bonus > 1) window.setTimeout(() => setShowSpark(false), 900);

    if (engine.isComplete()) {
      const finalTime = (now - startedAtRef.current) / 1000;
      setElapsed(finalTime);
      setFinished(true);
    }
  };

  const submitRanking = async () => {
    const name = rankingName.trim();
    if (!name) {
      setRankingError("ランキングに登録する名前を入力してください。");
      return;
    }
    setRankingSaving(true);
    setRankingError("");
    try {
      const response = await fetch("/api/games/bell/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, timeMs: Math.round(elapsed * 1000), taps }),
      });
      const body = await readRankingResponse(response);
      if (!response.ok) {
        const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : "記録を保存できませんでした。";
        throw new Error(message);
      }
      setRankingSubmitted(true);
      setRankings(await fetchRankings());
    } catch (error) {
      setRankingError(error instanceof Error ? error.message : "記録を保存できませんでした。");
    } finally {
      setRankingSaving(false);
    }
  };

  const reset = () => {
    engineRef.current?.reset(randomSeed());
    startedAtRef.current = null;
    setCount(0);
    setTaps(0);
    setElapsed(0);
    setFinished(false);
    setShowSpark(false);
    setRankingSubmitted(false);
    setRankingError("");
  };

  const percent = Math.min(100, (count / TARGET) * 100);

  return (
    <GameFrame
      title="除夜の鐘 2027"
      kicker="季節イベント · 2,027回"
      description="雪の夜の鐘楼で、左側の撞木を振って梵鐘を撞きます。マウスを動かすと視点をわずかに傾けられます。"
    >
      <div className="bell-game">
        <section className="bell-game-card">
          <div className="bell-scene-top">
            <div>
              <span className="tiny-label">3D 鐘楼ビュー</span>
              <strong>願いを込めて、ひと撞き。</strong>
            </div>
            <div className="bell-scene-controls">
              <span className="bell-badge">5倍ボーナスあり</span>
              <button
                className="bell-sound-toggle"
                type="button"
                onClick={() => setSoundEnabled(enabled => !enabled)}
                aria-label={soundEnabled ? "効果音をオフにする" : "効果音をオンにする"}
                aria-pressed={soundEnabled}
                title={soundEnabled ? "効果音をオフにする" : "効果音をオンにする"}
              >
                <span aria-hidden="true">{soundEnabled ? "🔉" : "🔇"}</span>
                <span>{soundEnabled ? "SE ON" : "SE OFF"}</span>
              </button>
            </div>
          </div>
          <ThreeBellScene strikeTriggerRef={strikeTriggerRef} prepareAudioRef={prepareAudioRef} soundEnabledRef={soundEnabledRef} finished={finished} />
          <div className="bell-action-area">
            <button className="bell-hit-button" onPointerDown={event => { if (event.isPrimary && event.button === 0) { event.preventDefault(); ring(); } }} onClick={event => { if (event.detail === 0) ring(); }} disabled={!ready || finished} type="button">
              <BellRing size={20} />
              <span>{finished ? "2,027回 達成" : ready ? "鐘を撞く" : "読み込み中…"}</span>
            </button>
            <p>
              {finished
                ? "新しい一年に、たくさんの福が訪れますように。"
                : "ボタンを押すと撞木が引き戻され、梵鐘の撞座に打ち当たります。"}
            </p>
            {showSpark && <div className="bell-bonus-toast">ご利益5倍 (+5)</div>}
          </div>
        </section>

        <aside className="bell-side-panel">
          <div className="bell-progress-head">
            <span>達成率</span>
            <strong>
              {Math.floor(percent)}
              <small>%</small>
            </strong>
          </div>
          <div className="bell-progress-track">
            <i style={{ width: `${percent}%` }} />
          </div>
          <div className="bell-count">
            <span>撞いた回数</span>
            <strong>
              {count.toLocaleString()}
              <small> / 2,027</small>
            </strong>
          </div>
          <div className="bell-stats-grid">
            <div>
              <Timer size={15} />
              <span>経過時間</span>
              <strong>{formatTime(elapsed)}</strong>
            </div>
            <div>
              <BellRing size={15} />
              <span>タップ数</span>
              <strong>{taps.toLocaleString()}</strong>
            </div>
          </div>
          <div className="bell-rule-note">
            <p>
              約167回に1回の確率で、5回分進む<strong>「五倍のご利益」</strong>が発生します。
            </p>
          </div>
          {finished && (
            <div className="bell-clear">
              <Trophy size={20} />
              <div>
                <strong>2,027回 達成</strong>
                <span>記録: {formatTime(elapsed)} · {taps.toLocaleString()}タップ</span>
              </div>
            </div>
          )}
          <div className="bell-records">
            <div className="bell-record-title">
              <span>
                <Medal size={15} /> オンラインランキング
              </span>
              <small>全プレイヤー</small>
            </div>
            {finished && !rankingSubmitted && <div className="bell-ranking-form">
              <label>
                ランキングに登録する名前
                <input
                  value={rankingName}
                  onChange={event => setRankingName(event.target.value)}
                  maxLength={24}
                  autoComplete="nickname"
                  aria-label="ランキングに登録する名前"
                  disabled={rankingSaving}
                />
              </label>
              <button type="button" onClick={submitRanking} disabled={rankingSaving || !rankingName.trim()}>
                {rankingSaving ? "登録中…" : "ランキングに登録"}
              </button>
            </div>}
            {rankingSubmitted && <p className="bell-ranking-success">ランキングに記録を登録しました。</p>}
            {rankingLoading ? <p>ランキングを読み込み中…</p> : rankings.length ? (
              rankings.map((entry, index) => (
                <div className="bell-record-row" key={entry.id}>
                  <span>#{index + 1} {entry.name}</span>
                  <strong>{formatTime(entry.timeMs / 1000)}</strong>
                </div>
              ))
            ) : !rankingError && (
              <p>まだ記録がありません。クリア後に名前を登録できます。</p>
            )}
          </div>
          <button className="arcade-secondary-button" onClick={reset} type="button">
            <RotateCcw size={15} /> 最初からやり直す
          </button>
          {engineError && (
            <p className="arcade-error" role="alert">
              {engineError}
            </p>
          )}
          {rankingError && <p className="arcade-error" role="alert">{rankingError}</p>}
        </aside>
      </div>
      <p className="bell-note">クリア記録はCloudflare D1のオンラインランキングに登録できます。</p>
    </GameFrame>
  );
}
