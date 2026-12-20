import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, Bell, Check, Download, ExternalLink, Flame, Gamepad2, ImagePlus, Search, Sparkles, Trophy, Undo2, Volume2, WandSparkles } from "lucide-react";

const games = [
  { slug: "2027nye-bell", title: "2027回 除夜の鐘", tag: "NEW YEAR", description: "一打に願いを込めて。たまに5倍鳴る、運試しの鐘つきタイムアタック。", color: "vermilion", icon: "◉" },
  { slug: "my-ema", title: "わたしの絵馬 2027", tag: "CREATE", description: "ペンとことばで、今年の願いを一枚に。Xでシェアしよう。", color: "gold", icon: "絵" },
  { slug: "holomemory-game", title: "ホロメン神経衰弱", tag: "BATTLE", description: "つよつよ用心棒・風真いろはに挑戦。記憶力で勝ち取れ！", color: "jade", icon: "♢" },
];

function Parallax({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState(0);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onScroll = () => setP(Math.min(1, window.scrollY / Math.max(1, document.body.scrollHeight - innerHeight)));
    const onMove = (e: MouseEvent) => setMouse({ x: (e.clientX / innerWidth - .5) * 2, y: (e.clientY / innerHeight - .5) * 2 });
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("mousemove", onMove);
    onScroll(); return () => { removeEventListener("scroll", onScroll); removeEventListener("mousemove", onMove); };
  }, []);
  return <div className="parallax-stage" style={{ "--scroll": p, "--mx": mouse.x, "--my": mouse.y } as React.CSSProperties}>
    <div className="plane plane-scene"/><div className="plane plane-mid"/><div className="plane plane-near"/>
    <div className="grain" />{children}
  </div>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  return <Parallax><header className="topbar"><Link href="/" className="brand"><span className="brand-mark">風</span><span>かざま隊 <b>GAME PORTAL</b></span></Link><nav><Link className={location === "/" ? "active" : ""} href="/">HOME</Link><a href="#games">GAMES</a><a href="https://official-kgp.com" target="_blank">DISCORD ↗</a></nav></header><main>{children}</main><footer><span>© 2027 かざま隊の集いの場</span><a href="https://official-kgp.com" target="_blank">公式サイトへ <ExternalLink size={13}/></a><span className="footer-note">遊び場は、ここから。</span></footer></Parallax>;
}

function HomePage() {
  const [query, setQuery] = useState("");
  const filtered = games.filter(g => `${g.title} ${g.tag} ${g.description}`.toLowerCase().includes(query.toLowerCase()));
  return <Shell><section className="hero"><div className="hero-copy"><p className="eyebrow"><Sparkles size={14}/> KAZAMA-TAI COMMUNITY ARCADE</p><h1>願いを鳴らす。<br/><em>記憶を遊ぶ。</em></h1><p className="lead">かざま隊の集いの場から、季節と物語を遊べる小さなゲームポータルがオープン。</p><div className="hero-actions"><a className="button primary" href="#games">ゲームを探す <ArrowRight size={17}/></a><a className="text-link" href="https://official-kgp.com" target="_blank">コミュニティについて ↗</a></div></div><div className="hero-badge"><span>PLAY<br/><b>01</b></span><small>SCROLL TO<br/>EXPLORE</small></div></section><section id="games" className="content-section"><div className="section-heading"><div><p className="eyebrow">/ SELECT YOUR PLAY</p><h2>今日、どれで遊ぶ？</h2></div><label className="search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ゲームを検索" /></label></div><div className="game-grid">{filtered.map((g, i) => <GameCard key={g.slug} game={g} index={i}/>)}</div></section><section className="manifesto"><div><p className="eyebrow">THE GATHERING PLACE</p><h2>遊ぶたび、<br/><span>集いが近くなる。</span></h2></div><p>ゲームは、ひとりで始めても<br/>誰かとつながるきっかけになる。<br/>かざま隊の季節を、一緒に楽しもう。</p></section></Shell>;
}

function GameCard({ game, index }: { game: typeof games[number]; index: number }) { return <Link href={`/${game.slug}`} className={`game-card ${game.color}`}><div className="card-top"><span>{String(index + 1).padStart(2, "0")} / {game.tag}</span><ArrowRight size={18}/></div><div className="card-icon">{game.icon}</div><h3>{game.title}</h3><p>{game.description}</p><div className="card-cta">PLAY NOW <span>↗</span></div></Link> }

function GameFrame({ title, kicker, children }: { title: string; kicker: string; children: React.ReactNode }) { return <Shell><section className="game-page"><Link href="/" className="back">← ALL GAMES</Link><div className="game-heading"><div><p className="eyebrow">{kicker}</p><h1>{title}</h1></div><div className="live-dot"><i/> LIVE PLAY</div></div>{children}</section></Shell>; }

function BellGame() {
  const [count, setCount] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const [finished, setFinished] = useState(false);
  const [last, setLast] = useState(1);
  const [scores, setScores] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem("kgp-bell-scores") || "[]"); } catch { return []; } });
  useEffect(() => { if (!start || finished) return; const id = setInterval(() => setTime((Date.now()-start)/1000), 40); return () => clearInterval(id); }, [start, finished]);
  const ring = () => {
    if (finished) return;
    if (!start) setStart(Date.now());
    const bonus = Math.random() < .006 ? 5 : 1;
    setLast(bonus);
    const next = Math.min(2027, count + bonus);
    setCount(next);
    if (next >= 2027) {
      const finalTime = start ? (Date.now()-start)/1000 : 0;
      setTime(finalTime); setFinished(true);
      const nextScores = [...scores, finalTime].sort((a,b)=>a-b).slice(0,3);
      setScores(nextScores); localStorage.setItem("kgp-bell-scores", JSON.stringify(nextScores));
    }
  };
  const reset = () => { setCount(0); setStart(null); setTime(0); setFinished(false); setLast(1); };
  return <GameFrame title="2027回 除夜の鐘" kicker="NEW YEAR / TIME ATTACK"><div className="bell-layout"><div className={`bell-arena ${finished ? "finished" : ""}`}><div className="bell-glow"/><button className="bell" onClick={ring} aria-label="鐘を鳴らす"><span>鐘</span><small>{last > 1 ? `+${last}` : "click"}</small></button><p>{finished ? "2027回達成。おめでとう！" : "クリックして鐘を鳴らす"}</p></div><aside className="game-panel"><div className="counter"><span>PROGRESS</span><strong>{count.toLocaleString()}<small> / 2027</small></strong><div className="progress"><i style={{width: `${count/2027*100}%`}}/></div></div><div className="timer"><span>TIME</span><b>{time.toFixed(2)}<small> sec</small></b></div><div className="tip"><Volume2 size={16}/><p>数百回に一度、<b>5倍のご利益</b>があるかも。</p></div>{finished && <div className="finish"><Trophy size={20}/><b>NEW RECORD?</b><span>{time.toFixed(2)}秒で完走</span></div>}{scores.length > 0 && <div className="ranking"><span>LOCAL TOP 3</span>{scores.map((score, i)=><div key={`${score}-${i}`}><b>0{i+1}</b><strong>{score.toFixed(2)}<small> sec</small></strong></div>)}</div>}<button className="button outline" onClick={reset}><Undo2 size={15}/> RESET</button></aside></div></GameFrame>
}

function EmaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState("2027年、いい一年になりますように");
  const [color, setColor] = useState("#3b1820");
  const drawing = useRef(false);
  useEffect(() => { const c = canvasRef.current!; const ctx = c.getContext("2d")!; ctx.fillStyle="#f4dfb5"; ctx.fillRect(0,0,c.width,c.height); ctx.strokeStyle="#cf6c45";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(0,50);ctx.lineTo(c.width,50);ctx.stroke(); }, []);
  const point = (e: React.PointerEvent) => { const c=canvasRef.current!; const r=c.getBoundingClientRect(); const ctx=c.getContext("2d")!; const x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height; if(e.type==="pointerdown"){drawing.current=true;ctx.beginPath();ctx.moveTo(x,y)} if(e.type==="pointermove"&&drawing.current){ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineCap="round";ctx.lineTo(x,y);ctx.stroke()} if(e.type==="pointerup") drawing.current=false; };
  const addText=()=>{const c=canvasRef.current!;const ctx=c.getContext("2d")!;ctx.fillStyle=color;ctx.font="bold 34px sans-serif";ctx.fillText(text.slice(0,18),70,180)};
  const addImage=(e: React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f);const img=new Image();img.onload=()=>{const c=canvasRef.current!;const ctx=c.getContext("2d")!;const scale=Math.min(240/img.width,180/img.height);ctx.drawImage(img,620,330,img.width*scale,img.height*scale);URL.revokeObjectURL(url)};img.src=url};
  const download=()=>{const a=document.createElement("a");a.download="my-ema-2027.png";a.href=canvasRef.current!.toDataURL("image/png");a.click()};
  return <GameFrame title="わたしの絵馬 2027" kicker="CREATE / SHARE YOUR WISH"><div className="ema-layout"><div className="ema-board"><canvas ref={canvasRef} width={900} height={620} onPointerDown={point} onPointerMove={point} onPointerUp={point} onPointerLeave={point}/><span className="ema-hint">ここに願いを描こう</span></div><aside className="game-panel"><label>願いごとを入力<input value={text} onChange={e=>setText(e.target.value)} /></label><button className="button primary" onClick={addText}><WandSparkles size={16}/> 文字を追加</button><label>ペンの色<div className="colors">{["#3b1820","#0c5551","#c26b3e","#e4b84a"].map(c=><button key={c} style={{background:c}} className={color===c?"selected":""} onClick={()=>setColor(c)}/>)}</div></label><label className="upload-label"><ImagePlus size={14}/> 画像を1枚追加<input type="file" accept="image/*" onChange={addImage}/></label><button className="button outline" onClick={download}><Download size={16}/> PNG保存</button><a className="button x-button" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("私の2027年の絵馬はこんな感じ！！ みんなも作ってみよう！")}&url=${encodeURIComponent(location.origin+"/my-ema")}`} target="_blank">𝕏 でシェアする</a><p className="mini-note">ペン・文字・画像1枚を重ねて作れます。</p></aside></div></GameFrame>
}

const cards = ["🌿","🦊","🌙","🎋","🪭","⛩️","🌿","🦊","🌙","🎋","🪭","⛩️"];
function MemoryGame() { const [deck,setDeck]=useState(()=>[...cards].sort(()=>Math.random()-.5)); const [open,setOpen]=useState<number[]>([]); const [matched,setMatched]=useState<number[]>([]); const [turn,setTurn]=useState(0); const click=(i:number)=>{if(open.length===2||open.includes(i)||matched.includes(i))return; const next=[...open,i];setOpen(next); if(next.length===2){setTurn(t=>t+1);if(deck[next[0]]===deck[next[1]]){setMatched(m=>[...m,...next]);setOpen([])}else setTimeout(()=>setOpen([]),650)}}; const reset=()=>{setDeck([...cards].sort(()=>Math.random()-.5));setOpen([]);setMatched([]);setTurn(0)}; return <GameFrame title="ホロメン神経衰弱" kicker="BATTLE / VS KAZAMA"><div className="memory-layout"><div><div className="memory-stats"><span>あなた <b>{matched.length/2}</b></span><span>TURN <b>{turn}</b></span><span>風真いろは <b>???</b></span></div><div className="memory-grid">{deck.map((c,i)=><button key={i} onClick={()=>click(i)} className={open.includes(i)||matched.includes(i)?"flipped":""}><span>?</span><b>{c}</b></button>)}</div></div><aside className="game-panel cpu"><div className="cpu-avatar">風</div><p className="eyebrow">CPU OPPONENT</p><h3>風真いろは</h3><p>「つよつよな用心棒に、勝てるかな？」</p><div className="cpu-meter"><i style={{width:`${Math.min(100, matched.length/12*100)}%`}}/></div><button className="button outline" onClick={reset}>NEW MATCH</button>{matched.length===12&&<div className="finish"><Trophy size={20}/><b>YOU WIN!</b><span>見事な記憶力です</span></div>}</aside></div></GameFrame> }

export default function Home() { const [path] = useLocation(); if(path === "/2027nye-bell") return <BellGame/>; if(path === "/my-ema") return <EmaGame/>; if(path === "/holomemory-game") return <MemoryGame/>; return <HomePage/>; }
