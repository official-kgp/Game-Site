import { useEffect, useRef, useState } from "react";
import { BellRing, Medal, RotateCcw, Sparkles, Timer, Trophy } from "lucide-react";
import GameFrame from "./GameFrame";
import ThreeBellScene from "./ThreeBellScene";
import { loadGameCore, randomSeed, type BellEngine } from "./engine";

const TARGET = 2027;
const STORAGE_KEY = "kgp-bell-records-v2";

function readRecords(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is number => typeof item === "number" && Number.isFinite(item) && item >= 0).sort((a, b) => a - b).slice(0, 5);
  } catch {
    return [];
  }
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return minutes > 0 ? `${minutes}:${rest.toFixed(2).padStart(5, "0")}` : rest.toFixed(2);
}

export default function BellGame() {
  const engineRef = useRef<BellEngine | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [engineError, setEngineError] = useState("");
  const [count, setCount] = useState(0);
  const [taps, setTaps] = useState(0);
  const [lastBonus, setLastBonus] = useState(1);
  const [swingKey, setSwingKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [records, setRecords] = useState<number[]>(readRecords);
  const [showSpark, setShowSpark] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadGameCore().then(core => {
      if (!mounted) return;
      engineRef.current = new core.BellGame(randomSeed());
      setReady(true);
    }).catch(error => {
      if (mounted) setEngineError(error instanceof Error ? error.message : "ゲームエンジンを読み込めませんでした。");
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!ready || startedAtRef.current === null || finished) return;
    const timer = window.setInterval(() => {
      if (startedAtRef.current !== null) setElapsed((performance.now() - startedAtRef.current) / 1000);
    }, 50);
    return () => window.clearInterval(timer);
  }, [ready, finished, startedAtRef.current]);

  const ring = () => {
    const engine = engineRef.current;
    if (!engine || finished) return;
    const now = performance.now();
    if (startedAtRef.current === null) startedAtRef.current = now;
    const bonus = engine.tap();
    setLastBonus(bonus);
    setCount(engine.getCount());
    setTaps(engine.getTapCount());
    setSwingKey(value => value + 1);
    setShowSpark(bonus > 1);
    if (bonus > 1) window.setTimeout(() => setShowSpark(false), 850);

    if (engine.isComplete()) {
      const finalTime = (now - startedAtRef.current) / 1000;
      setElapsed(finalTime);
      setFinished(true);
      const next = [...records, finalTime].sort((a, b) => a - b).slice(0, 5);
      setRecords(next);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage may be disabled */ }
    }
  };

  const reset = () => {
    engineRef.current?.reset(randomSeed());
    startedAtRef.current = null;
    setCount(0);
    setTaps(0);
    setLastBonus(1);
    setElapsed(0);
    setFinished(false);
    setSwingKey(value => value + 1);
    setShowSpark(false);
  };

  const percent = Math.min(100, count / TARGET * 100);

  return (
    <GameFrame title="除夜の鐘 2027" kicker="NEW YEAR · 2027 RINGS" description="雪の夜の鐘楼で、一年の願いを込めて。2027回の鐘を撞いて新年を迎えよう。">
      <div className="bell-game">
        <section className="bell-game-card">
          <div className="bell-scene-top">
            <div><span className="tiny-label">NEW YEAR CHALLENGE</span><strong>願いを込めて、ひと撞き。</strong></div>
            <span className="bell-badge"><Sparkles size={13}/> 5倍のご利益あり</span>
          </div>
          <ThreeBellScene swingKey={swingKey} finished={finished}/>
          <div className="bell-action-area">
            <button className="bell-hit-button" onClick={ring} disabled={!ready || finished}>
              <BellRing size={21}/><span>{finished ? "達成！おめでとう" : ready ? "鐘を撞く" : "準備中…"}</span><kbd> TAP </kbd>
            </button>
            <p>{finished ? "すばらしい！新しい一年に、たくさんの福が訪れますように。" : "ボタンを押すと、撞木が揺れて梵鐘に当たります。"}</p>
            {showSpark && <div className="bell-bonus-toast"><Sparkles size={16}/> ご利益5倍！ +5</div>}
          </div>
        </section>

        <aside className="bell-side-panel">
          <div className="bell-progress-head"><span>YOUR PROGRESS</span><strong>{Math.floor(percent)}<small>%</small></strong></div>
          <div className="bell-progress-track"><i style={{ width: percent + "%" }}/></div>
          <div className="bell-count"><span>鐘を撞いた回数</span><strong>{count.toLocaleString()}<small> / 2,027</small></strong></div>
          <div className="bell-stats-grid">
            <div><Timer size={16}/><span>TIME</span><strong>{formatTime(elapsed)}</strong></div>
            <div><BellRing size={16}/><span>TAPS</span><strong>{taps.toLocaleString()}</strong></div>
          </div>
          <div className="bell-rule-note"><Sparkles size={17}/><p>約167回に1回、5回分進む<strong>「五倍のご利益」</strong>が発生します。</p></div>
          {finished && <div className="bell-clear"><Trophy size={22}/><div><strong>2027 RINGS COMPLETE!</strong><span>{formatTime(elapsed)}で達成</span></div></div>}
          <div className="bell-records">
            <div className="bell-record-title"><span><Medal size={15}/> MY BEST</span><small>この端末の記録</small></div>
            {records.length ? records.map((score, index) => <div className="bell-record-row" key={score + "-" + index}><span>#{index + 1}</span><strong>{formatTime(score)}</strong></div>) : <p>まだ記録がありません。最初の記録を作ろう！</p>}
          </div>
          <button className="arcade-secondary-button" onClick={reset}><RotateCcw size={16}/> 最初からやり直す</button>
          {engineError && <p className="arcade-error" role="alert">{engineError}</p>}
        </aside>
      </div>
      <p className="bell-note">記録は現在のブラウザに保存されます。端末間ランキングは今後の拡張対象です。</p>
    </GameFrame>
  );
}
