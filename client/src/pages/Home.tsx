import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { ArrowRight, ArrowUpRight, BellRing, Download, ExternalLink, ImagePlus, RotateCcw, Search, Sparkles, Trophy, Undo2, Volume2, WandSparkles } from "lucide-react";

const games = [
  { slug: "2027nye-bell", title: "2027回 除夜の鐘", tag: "NEW YEAR", description: "雪の夜の鐘楼で、願いを込めて鐘を撞こう。めざせ2027回。", accent: "amber", number: "01" },
  { slug: "my-ema", title: "わたしの絵馬 2027", tag: "CREATE", description: "ことばや手描きで、新しい一年の願いを一枚に。", accent: "coral", number: "02" },
  { slug: "holomemory-game", title: "ホロメン神経衰弱", tag: "MEMORY", description: "カードの場所を覚えて、ペアをそろえよう。", accent: "mint", number: "03" },
];

function SiteShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <div className="site-shell">
    <header className="site-header">
      <Link href="/" className="site-brand" aria-label="かざま隊 GAME PORTAL ホーム"><span className="brand-symbol">風</span><span className="brand-wordmark">かざま隊 <small>GAME PORTAL</small></span></Link>
      <nav className="site-nav" aria-label="メインナビゲーション">
        <Link href="/" className={location === "/" ? "is-current" : ""}>HOME</Link>
        <a href="/#games">GAMES</a>
        <a href="https://official-kgp.com" target="_blank" rel="noreferrer">COMMUNITY <ArrowUpRight size={13}/></a>
      </nav>
    </header>
    <main>{children}</main>
    <footer className="site-footer">
      <Link href="/" className="footer-brand">KAZAMA-TAI <span>GAME PORTAL</span></Link>
      <span>© 2027 かざま隊の集いの場</span>
      <a href="https://official-kgp.com" target="_blank" rel="noreferrer">公式コミュニティ <ExternalLink size={13}/></a>
    </footer>
  </div>;
}

function HomePage() {
  const [query, setQuery] = useState("");
  const filteredGames = useMemo(() => games.filter(game => (game.title + " " + game.tag + " " + game.description).toLowerCase().includes(query.trim().toLowerCase())), [query]);
  return <SiteShell>
    <section className="portal-hero">
      <div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/>
      <div className="hero-content">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}><Sparkles size={15}/> KAZAMA-TAI COMMUNITY ARCADE</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65, delay: .08 }}>好きな時間を、<br/><span>遊びに変えよう。</span></motion.h1>
        <motion.p className="hero-description" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .6, delay: .2 }}>季節のイベントも、ちょっとした腕試しも。<br/>かざま隊のための小さなゲームポータル。</motion.p>
        <motion.div className="hero-buttons" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, delay: .3 }}>
          <a className="primary-button" href="#games">ゲームを選ぶ <ArrowRight size={17}/></a><span className="hero-caption">PLAY · CREATE · CONNECT</span>
        </motion.div>
      </div>
      <motion.div className="hero-feature" initial={{ opacity: 0, scale: .94, rotate: 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: .8, delay: .15 }}>
        <div className="feature-sky"><span className="feature-moon"/><span className="feature-star star-a">✦</span><span className="feature-star star-b">✧</span><div className="feature-roof"/><div className="feature-pillars"><i/><i/><i/></div><div className="feature-bell"><span/></div><div className="feature-snow snow-a"/><div className="feature-snow snow-b"/><div className="feature-snow snow-c"/></div>
        <div className="feature-label"><span>SEASONAL PICK</span><strong>除夜の鐘 2027</strong><Link href="/2027nye-bell">遊んでみる <ArrowUpRight size={14}/></Link></div>
      </motion.div>
      <div className="hero-bottom-note"><span>01 — 03</span><span>SCROLL TO DISCOVER</span><span className="note-line"/></div>
    </section>
    <section className="games-section" id="games">
      <div className="section-topline"><span>THE ARCADE</span><span>小さな遊び場、ひろがる楽しみ。</span></div>
      <div className="section-heading"><div><p className="eyebrow">/ SELECT YOUR PLAY</p><h2>今日、どれで遊ぶ？</h2></div><label className="game-search"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="ゲームを検索" aria-label="ゲームを検索"/></label></div>
      {filteredGames.length ? <div className="game-grid">{filteredGames.map((game, index) => <motion.div key={game.slug} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .45, delay: index * .08 }}>
        <Link href={"/" + game.slug} className={"game-card card-" + game.accent}>
          <div className="game-card-top"><span>{game.number} / {game.tag}</span><ArrowUpRight size={18}/></div>
          <div className="game-card-art" aria-hidden="true">{game.slug === "2027nye-bell" ? <div className="mini-bell-scene"><i/><b/></div> : game.slug === "my-ema" ? <div className="mini-ema"><span>願</span><i/></div> : <div className="mini-cards"><i/><i/><i/></div>}</div>
          <h3>{game.title}</h3><p>{game.description}</p><div className="game-card-bottom"><span>PLAY NOW</span><span className="card-arrow"><ArrowRight size={16}/></span></div>
        </Link>
      </motion.div>)}</div> : <div className="empty-search">「{query}」に一致するゲームはありません。</div>}
    </section>
    <section className="community-strip"><div><p className="eyebrow">THE GATHERING PLACE</p><h2>遊びの先に、<br/><span>みんなの居場所。</span></h2></div><p>ひとりで遊んでも、みんなで楽しんでも。<br/>ここで生まれた思い出が、次の会話のきっかけに。<br/>かざま隊の時間を、一緒に楽しもう。</p><a href="https://official-kgp.com" target="_blank" rel="noreferrer">コミュニティを見る <ArrowUpRight size={16}/></a></section>
  </SiteShell>;
}

function GameFrame({ title, kicker, children }: { title: string; kicker: string; children: ReactNode }) {
  return <SiteShell><section className="game-page"><Link href="/" className="back-link">← ゲーム一覧へ戻る</Link><div className="game-page-heading"><div><p className="eyebrow">/{kicker}</p><h1>{title}</h1></div><span className="game-status"><i/> READY TO PLAY</span></div>{children}</section></SiteShell>;
}

const TARGET = 2027;
const stars = Array.from({ length: 34 }, (_, i) => ({ left: ((i * 37 + 11) % 100) + "%", top: ((i * 53 + 7) % 76) + "%", opacity: .35 + ((i * 17) % 60) / 100, animationDelay: ((i % 8) * -.7) + "s" }));
const snow = Array.from({ length: 22 }, (_, i) => ({ left: ((i * 43 + 5) % 100) + "%", animationDelay: ((i % 11) * -.8) + "s", animationDuration: (7 + (i % 5) * 1.5) + "s" }));

function readBellScores(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem("kgp-bell-scores") || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0).sort((a, b) => a - b).slice(0, 3);
  } catch { return []; }
}

function BellScene({ count, lastBonus, swingKey, finished, onRing, onReset }: { count: number; lastBonus: number; swingKey: number; finished: boolean; onRing: () => void; onReset: () => void }) {
  return <div className={"bell-scene " + (finished ? "is-finished" : "")}>
    <div className="scene-sky"><div className="scene-moon"/>{stars.map((style, i) => <i className="scene-star" key={i} style={style}/>)}{snow.map((style, i) => <i className="scene-snow" key={i} style={style}/>)}<div className="distant-mountain mountain-left"/><div className="distant-mountain mountain-right"/></div>
    <div className="scene-ground"/>
    <div className="bell-structure" aria-hidden="true">
      <div className="shrine-roof"><span/><i/></div><div className="shrine-upper-beam"/>
      <div className="shrine-column column-left"/><div className="shrine-column column-right"/><div className="shrine-back-column"/>
      <div className="shrine-lower-beam"/><div className="shrine-platform"/><div className="bell-hanging-rope"/>
      <div className="bell-holder" key={swingKey}><div className="bell-metal"><span className="bell-highlight"/><i/><i/><i/><b/></div></div>
      <div className="bell-mallet" key={"mallet-" + swingKey}><span/></div>
      <div className="scene-lantern lantern-left"><i/></div><div className="scene-lantern lantern-right"><i/></div>
    </div>
    <div className="scene-counter"><div><span>除夜の鐘</span><small>YEAR-END BELL CHALLENGE</small></div><strong>{count.toLocaleString()}<small> / {TARGET.toLocaleString()}</small></strong><div className="scene-progress"><i style={{ width: (count / TARGET * 100) + "%" }}/></div><button className="scene-reset" onClick={onReset} aria-label="最初からやり直す"><RotateCcw size={15}/> 最初から</button></div>
    <div className="hit-number" key={swingKey}>{lastBonus > 1 ? "+" + lastBonus : "+1"}</div>
    <div className="scene-bottom"><button className="ring-button" onClick={onRing} disabled={finished}><BellRing size={19}/><span>{finished ? "2027回達成！" : "鐘を撞く"}</span><kbd>タップ</kbd></button><p>{finished ? "一年の願いを込めて。達成おめでとう！" : "鐘をタップして、2027回を目指そう。"}</p></div>
    {finished && <div className="scene-complete"><span>CONGRATULATIONS</span><strong>2027回達成！</strong><button onClick={onReset}>もう一度挑戦する</button></div>}
  </div>;
}

function BellGame() {
  const [count, setCount] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [lastBonus, setLastBonus] = useState(1);
  const [swingKey, setSwingKey] = useState(0);
  const [scores, setScores] = useState<number[]>(readBellScores);
  useEffect(() => {
    if (startedAt === null || finished) return;
    const timer = window.setInterval(() => setElapsed((performance.now() - startedAt) / 1000), 40);
    return () => window.clearInterval(timer);
  }, [startedAt, finished]);
  const ring = () => {
    if (finished) return;
    const now = performance.now(); const start = startedAt === null ? now : startedAt;
    if (startedAt === null) setStartedAt(now);
    const bonus = Math.random() < .006 ? 5 : 1; const next = Math.min(TARGET, count + bonus);
    setLastBonus(bonus); setCount(next); setSwingKey(key => key + 1);
    if (next >= TARGET) {
      const finalTime = (now - start) / 1000; setElapsed(finalTime); setFinished(true);
      const nextScores = [...scores, finalTime].sort((a, b) => a - b).slice(0, 3); setScores(nextScores);
      try { localStorage.setItem("kgp-bell-scores", JSON.stringify(nextScores)); } catch { /* browser storage can be unavailable */ }
    }
  };
  const reset = () => { setCount(0); setStartedAt(null); setElapsed(0); setFinished(false); setLastBonus(1); setSwingKey(key => key + 1); };
  return <GameFrame title="2027回 除夜の鐘" kicker="NEW YEAR / TIME ATTACK">
    <div className="bell-game-layout">
      <BellScene count={count} lastBonus={lastBonus} swingKey={swingKey} finished={finished} onRing={ring} onReset={reset}/>
      <aside className="bell-info-panel">
        <div className="info-panel-heading"><span>YOUR CHALLENGE</span><BellRing size={19}/></div>
        <div className="stat-block"><span>経過時間</span><strong>{elapsed.toFixed(2)}<small> sec</small></strong></div>
        <div className="stat-block"><span>鐘を撞いた回数</span><strong>{count.toLocaleString()}<small> / 2027</small></strong></div>
        <div className="bonus-note"><Sparkles size={18}/><p>まれに<strong>5倍のご利益</strong>！一打で5回分進むことがあります。</p></div>
        {finished && <div className="result-card"><Trophy size={21}/><div><b>CHALLENGE CLEAR</b><span>{elapsed.toFixed(2)}秒で達成</span></div></div>}
        <div className="local-ranking"><div className="ranking-heading"><span>BEST RECORDS</span><small>この端末の記録</small></div>{scores.length ? scores.map((score, index) => <div className="ranking-row" key={score + "-" + index}><span>0{index + 1}</span><strong>{score.toFixed(2)}<small> sec</small></strong></div>) : <p className="no-record">まだ記録がありません。最初の記録を作ろう！</p>}</div>
        <button className="secondary-button" onClick={reset}><Undo2 size={16}/> リセット</button>
      </aside>
    </div>
    <p className="game-footnote"><Volume2 size={14}/> 記録はこの端末のブラウザに保存されます。端末間での共有には対応していません。</p>
  </GameFrame>;
}

function EmaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null); const drawing = useRef(false);
  const [wish, setWish] = useState("2027年、いい一年になりますように"); const [color, setColor] = useState("#294b45"); const [hasDrawing, setHasDrawing] = useState(false);
  const initialize = () => {
    const canvas = canvasRef.current; const context = canvas?.getContext("2d"); if (!canvas || !context) return;
    context.fillStyle = "#f3e5c8"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#c77b58"; context.lineWidth = 13; context.beginPath(); context.moveTo(0, 54); context.lineTo(canvas.width, 54); context.stroke();
    context.fillStyle = "#b56b4d"; context.font = "600 23px serif"; context.fillText("かざま隊の絵馬", 36, 39);
  };
  useEffect(() => { initialize(); }, []);
  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current; const context = canvas?.getContext("2d"); if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect(); const x = (event.clientX - rect.left) * canvas.width / rect.width; const y = (event.clientY - rect.top) * canvas.height / rect.height;
    if (event.type === "pointerdown") { drawing.current = true; canvas.setPointerCapture(event.pointerId); context.beginPath(); context.moveTo(x, y); }
    else if (event.type === "pointermove" && drawing.current) { context.strokeStyle = color; context.lineWidth = 7; context.lineCap = "round"; context.lineJoin = "round"; context.lineTo(x, y); context.stroke(); setHasDrawing(true); }
    else if (event.type === "pointerup" || event.type === "pointercancel") drawing.current = false;
  };
  const addText = () => {
    const context = canvasRef.current?.getContext("2d"); if (!context || !wish.trim()) return;
    context.save(); context.fillStyle = color; context.font = "bold 34px sans-serif"; context.textAlign = "center"; context.textBaseline = "middle"; context.fillText(wish.trim().slice(0, 24), 450, 300, 760); context.restore(); setHasDrawing(true);
  };
  const addImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file); const image = new Image();
    image.onload = () => { const canvas = canvasRef.current; const context = canvas?.getContext("2d"); if (canvas && context) { const scale = Math.min(230 / image.width, 190 / image.height); context.drawImage(image, 600, 360, image.width * scale, image.height * scale); setHasDrawing(true); } URL.revokeObjectURL(url); };
    image.onerror = () => URL.revokeObjectURL(url); image.src = url; event.target.value = "";
  };
  const download = () => { const canvas = canvasRef.current; if (!canvas) return; const anchor = document.createElement("a"); anchor.download = "kgp-ema-2027.png"; anchor.href = canvas.toDataURL("image/png"); anchor.click(); };
  const clear = () => { initialize(); setHasDrawing(false); };
  return <GameFrame title="わたしの絵馬 2027" kicker="CREATE / SHARE YOUR WISH">
    <div className="ema-layout">
      <div className="ema-board"><canvas ref={canvasRef} width={900} height={620} onPointerDown={draw} onPointerMove={draw} onPointerUp={draw} onPointerCancel={draw} aria-label="絵馬のお絵描きエリア"/><span className="ema-board-caption">YOUR WISH, YOUR DESIGN</span></div>
      <aside className="ema-controls">
        <label className="control-label">願いごとを入力<input value={wish} onChange={event => setWish(event.target.value)} maxLength={40}/></label>
        <button className="primary-button full-button" onClick={addText}><WandSparkles size={16}/> 文字を追加</button>
        <div className="control-label">ペンの色<div className="color-options">{["#294b45", "#8b3e36", "#c07836", "#384d78"].map(value => <button key={value} aria-label={"色 " + value} className={color === value ? "selected" : ""} style={{ background: value }} onClick={() => setColor(value)}/>)}</div></div>
        <label className="upload-button"><ImagePlus size={16}/> 画像を追加<input type="file" accept="image/*" onChange={addImage}/></label>
        <button className="secondary-button" onClick={download}><Download size={16}/> PNGで保存</button>
        <button className="secondary-button" onClick={clear}><RotateCcw size={16}/> 描画をクリア</button>
        <a className="share-button" href={"https://twitter.com/intent/tweet?text=" + encodeURIComponent("2027年の願いを絵馬にしました！") + "&url=" + encodeURIComponent(window.location.origin + "/my-ema")} target="_blank" rel="noreferrer">𝕏 でシェアする <ArrowUpRight size={15}/></a>
        <p className="control-note">{hasDrawing ? "作品ができてきました。PNGで保存できます。" : "キャンバスをなぞって自由に描いてみよう。"}</p>
      </aside>
    </div>
  </GameFrame>;
}

const memoryFaces = ["🌿", "🦊", "🌙", "🎋", "🪭", "⛩️"];
function shuffle<T,>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function MemoryGame() {
  const [deck, setDeck] = useState(() => shuffle([...memoryFaces, ...memoryFaces]));
  const [open, setOpen] = useState<number[]>([]); const [matched, setMatched] = useState<number[]>([]); const [turns, setTurns] = useState(0); const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (open.length !== 2 || deck[open[0]] === deck[open[1]]) return;
    setLocked(true); const timer = window.setTimeout(() => { setOpen([]); setLocked(false); }, 750);
    return () => window.clearTimeout(timer);
  }, [open, deck]);
  const choose = (index: number) => {
    if (locked || open.length === 2 || open.includes(index) || matched.includes(index)) return;
    const next = [...open, index]; setOpen(next);
    if (next.length === 2) { setTurns(value => value + 1); if (deck[next[0]] === deck[next[1]]) { setMatched(value => [...value, ...next]); setOpen([]); } }
  };
  const reset = () => { setDeck(shuffle([...memoryFaces, ...memoryFaces])); setOpen([]); setMatched([]); setTurns(0); setLocked(false); };
  const complete = matched.length === deck.length;
  return <GameFrame title="ホロメン神経衰弱" kicker="MEMORY / SOLO CHALLENGE">
    <div className="memory-layout"><div className="memory-main">
      <div className="memory-stats"><span>そろえたペア <b>{matched.length / 2} / 6</b></span><span>チャレンジ回数 <b>{turns}</b></span></div>
      <div className="memory-grid">{deck.map((face, index) => { const revealed = open.includes(index) || matched.includes(index); return <button key={index} className={revealed ? "is-revealed" : ""} onClick={() => choose(index)} aria-label={revealed ? "カード " + face : "伏せられたカード"} aria-pressed={revealed}><span>?</span><b>{face}</b></button>; })}</div>
      {complete && <div className="memory-complete"><Trophy size={21}/><div><strong>ALL PAIRS FOUND!</strong><span>{turns}回で全てのペアをそろえました。</span></div></div>}
    </div>
    <aside className="memory-side"><div className="memory-side-icon">記</div><p className="eyebrow">SOLO CHALLENGE</p><h2>記憶力に挑戦。</h2><p>カードを2枚ずつめくって、同じ絵柄のペアを見つけよう。</p><div className="memory-progress"><span>PROGRESS</span><b>{Math.round(matched.length / deck.length * 100)}%</b><i><em style={{ width: (matched.length / deck.length * 100) + "%" }}/></i></div><button className="secondary-button" onClick={reset}><RotateCcw size={16}/> もう一度遊ぶ</button></aside></div>
  </GameFrame>;
}

export default function Home() {
  const [path] = useLocation();
  if (path === "/2027nye-bell") return <BellGame/>;
  if (path === "/my-ema") return <EmaGame/>;
  if (path === "/holomemory-game") return <MemoryGame/>;
  return <HomePage/>;
}
