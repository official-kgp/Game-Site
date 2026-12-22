import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, BellRing, ExternalLink, Gamepad2, Image, Search, Sparkles, Swords, Users } from "lucide-react";
import { Link, useLocation } from "wouter";
import BellGame from "../games/BellGame";
import EmaEditor from "../games/EmaEditor";
import MemoryGame from "../games/MemoryGame";
import "../games/arcade.css";

const games = [
  { slug: "/2027nye-bell", number: "01", category: "SEASONAL EVENT", title: "除夜の鐘 2027", description: "雪の夜に響く、一年の締めくくり。2027回の鐘を撞いて新年を迎えよう。", icon: BellRing, accent: "bell", stamp: "NEW YEAR", cta: "鐘を撞きに行く" },
  { slug: "/my-ema", number: "02", category: "CREATIVE STUDIO", title: "わたしの絵馬", description: "手描きも、ことばも、写真も。世界にひとつの願いをデザインしよう。", icon: Image, accent: "ema", stamp: "MAKE IT YOURS", cta: "絵馬をつくる" },
  { slug: "/holomemory-game", number: "03", category: "MEMORY MATCH", title: "ホロメン神経衰弱", description: "風真いろはとCPU対戦。オンラインで、見知らぬ誰かとも真剣勝負。", icon: Swords, accent: "memory", stamp: "PLAY TOGETHER", cta: "対戦してみる" },
];

function PortalHeader() {
  return <header className="portal-v2-header">
    <Link href="/" className="portal-v2-logo"><span className="portal-v2-logo-mark">K</span><span><strong>かざま隊</strong><small>GAME PORTAL</small></span></Link>
    <nav><a href="#games">GAMES</a><a href="#about">ABOUT</a><a href="https://official-kgp.com" target="_blank" rel="noreferrer">COMMUNITY <ExternalLink size={13}/></a></nav>
    <a className="portal-v2-header-cta" href="#games">遊びに行く <ArrowUpRight size={15}/></a>
  </header>;
}

function PortalHome() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const filtered = useMemo(() => games.filter(game => {
    const matchesText = `${game.title} ${game.description} ${game.category} ${game.stamp}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === "ALL" || game.category === category;
    return matchesText && matchesCategory;
  }), [query, category]);

  return <div className="portal-v2-shell">
    <PortalHeader/>
    <main>
      <section className="portal-v2-hero">
        <div className="portal-v2-hero-copy">
          <motion.div className="portal-v2-pill" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}><Sparkles size={14}/> KAZAMA-TAI COMMUNITY ARCADE</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55, delay: .05 }}>ちょっと遊ぶが、<br/><span>今日を楽しくする。</span></motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .2 }}>季節のイベントも、クリエイティブも、真剣勝負も。<br/>かざま隊のための、ちいさな遊び場へようこそ。</motion.p>
          <div className="portal-v2-hero-actions"><a href="#games" className="portal-v2-primary">ゲームを選ぶ <ArrowDown size={16}/></a><span>PLAY · CREATE · CONNECT</span></div>
          <div className="portal-v2-hero-foot"><span><i/> いつでも遊べる</span><span><Users size={14}/> ひとりでも、誰かとでも</span></div>
        </div>
        <motion.div className="portal-v2-hero-art" initial={{ opacity: 0, scale: .9, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: .75, delay: .12 }}>
          <div className="hero-art-orbit orbit-a"/><div className="hero-art-orbit orbit-b"/>
          <div className="hero-art-card art-bell"><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span><div className="art-moon"/><div className="art-roof"><i/></div><div className="art-post post-left"/><div className="art-post post-right"/><div className="art-bell-shape"/><div className="art-snow snow-one"/><div className="art-snow snow-two"/><div className="art-ground"/></div>
          <span className="hero-sticker sticker-top">LET'S PLAY!</span><span className="hero-sticker sticker-bottom">KGP ARCADE <b>✦</b></span>
          <div className="hero-art-caption"><span>SEASONAL PICK</span><strong>除夜の鐘 2027</strong><Link href="/2027nye-bell">今すぐ遊ぶ <ArrowRight size={14}/></Link></div>
        </motion.div>
        <div className="portal-v2-hero-deco deco-star">✳</div><div className="portal-v2-hero-deco deco-dot">●</div>
      </section>

      <section className="portal-v2-games" id="games">
        <div className="portal-v2-section-head"><div><span className="portal-v2-overline">01 / THE ARCADE</span><h2>今日は、どれで遊ぶ？<span>🎮</span></h2><p>気になるカードを選んで、さっそくスタート！</p></div><div className="portal-v2-count"><strong>0{filtered.length}</strong><span>GAMES FOUND</span></div></div>
        <div className="portal-v2-filters">
          <label className="portal-v2-search"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="ゲームを検索…" aria-label="ゲームを検索"/></label>
          <div className="portal-v2-chips">{["ALL", "SEASONAL EVENT", "CREATIVE STUDIO", "MEMORY MATCH"].map(item => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item === "ALL" ? "すべて" : item === "SEASONAL EVENT" ? "イベント" : item === "CREATIVE STUDIO" ? "つくる" : "対戦・ゲーム"}</button>)}</div>
        </div>
        <div className="portal-v2-game-grid">
          {filtered.map((game, index) => {
            const Icon = game.icon;
            return <motion.div key={game.slug} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .1 }} transition={{ duration: .42, delay: index * .08 }}>
              <Link href={game.slug} className={`portal-v2-game-card card-${game.accent}`}>
                <div className="portal-v2-card-top"><span>{game.number} / {game.category}</span><ArrowUpRight size={17}/></div>
                <div className="portal-v2-card-art"><div className="card-art-orb"/><Icon size={52}/><span className="card-art-stamp">{game.stamp}</span></div>
                <div className="portal-v2-card-content"><h3>{game.title}</h3><p>{game.description}</p></div>
                <div className="portal-v2-card-bottom"><span>{game.cta}</span><i><ArrowRight size={16}/></i></div>
              </Link>
            </motion.div>;
          })}
        </div>
        {filtered.length === 0 && <div className="portal-v2-empty"><span>🔎</span><strong>見つかりませんでした</strong><p>検索ワードやカテゴリを変えてみてね。</p><button onClick={() => { setQuery(""); setCategory("ALL"); }}>条件をリセット</button></div>}
      </section>

      <section className="portal-v2-about" id="about">
        <div className="about-sticker">KAZAMA-TAI<br/><b>✦</b></div>
        <div><span className="portal-v2-overline">02 / BEYOND THE GAME</span><h2>遊びの先に、<br/><span>みんなの居場所。</span></h2></div>
        <p>ここで遊んだことが、誰かとの会話のきっかけに。<br/>かざま隊の集いの場では、風真いろはを応援する仲間たちが集まっています。<br/>ゲームも、推し活も、日々の雑談も。あなたの「好き」を持ち寄ろう。</p>
        <a href="https://official-kgp.com" target="_blank" rel="noreferrer">かざま隊の集いの場を見る <ArrowUpRight size={17}/></a>
      </section>
      <section className="portal-v2-bottom-note"><span>GOOD LUCK & HAVE FUN!</span><span>MADE WITH <b>♥</b> FOR KAZAMA-TAI</span></section>
    </main>
    <footer className="portal-v2-footer"><Link href="/" className="portal-v2-footer-logo">KGP <span>GAME PORTAL</span></Link><span>© 2027 かざま隊の集いの場</span><a href="https://official-kgp.com" target="_blank" rel="noreferrer">OFFICIAL COMMUNITY <ExternalLink size={12}/></a></footer>
  </div>;
}

export default function Home() {
  const [path] = useLocation();
  if (path === "/2027nye-bell") return <BellGame/>;
  if (path === "/my-ema") return <EmaEditor/>;
  if (path === "/holomemory-game") return <MemoryGame/>;
  return <PortalHome/>;
}
