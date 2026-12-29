import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, ExternalLink, Search } from "lucide-react";
import { Link, useLocation } from "wouter";
import BellGame from "../games/BellGame";
import EmaEditor from "../games/EmaEditor";
import HoloXFukuwarai from "../games/HoloXFukuwarai";
import MemoryGame from "../games/MemoryGame";
import OmikujiGame from "../games/OmikujiGame";
import PcBuilder from "../games/pc-builder";

type GameAccent = "bell" | "ema" | "memory" | "omikuji" | "fukuwarai";

type GameEntry = {
  slug: string;
  index: string;
  category: string;
  categoryLabel: string;
  title: string;
  description: string;
  accent: GameAccent;
  meta: string;
  cta: string;
};

const games: GameEntry[] = [
  {
    slug: "/2027nye-bell",
    index: "01",
    category: "SEASONAL",
    categoryLabel: "季節イベント",
    title: "除夜の鐘 - 2027",
    description: "雪の夜の鐘楼で、撞木を揺らして梵鐘を撞く3Dミニゲーム。2027回達成までのタイムを競い合おう！",
    accent: "bell",
    meta: "3D / タイム計測",
    cta: "鐘を撞く",
  },
  {
    slug: "/my-ema",
    index: "02",
    category: "CREATE",
    categoryLabel: "つくる",
    title: "わたしの絵馬",
    description: "手描き・文字・写真を自由にレイアウトして絵馬を作成。フレーム変更やPNG書き出し、X共有に対応しています。",
    accent: "ema",
    meta: "エディタ / PNG保存",
    cta: "絵馬をつくる",
  },
  {
    slug: "/holomemory-game",
    index: "03",
    category: "MATCH",
    categoryLabel: "対戦ゲーム",
    title: "ホロメン神経衰弱",
    description: "CPU戦と、部屋コード不要の自動マッチングによるオンライン対戦。同じ絵柄を揃えてスコアを競います。",
    accent: "memory",
    meta: "CPU / オンライン対戦",
    cta: "対戦を始める",
  },
  {
    slug: "/holox-fukuwarai",
    index: "04",
    category: "CREATE",
    categoryLabel: "つくる",
    title: "HoloX 福笑い",
    description: "顔のパーツを動かして福笑いを作ろう。完成した作品はPNG保存やX共有ができます。",
    accent: "fukuwarai",
    meta: "顔パーツ / PNG保存",
    cta: "福笑いで遊ぶ",
  },
  {
    slug: "/2027-omikuji",
    index: "05",
    category: "SEASONAL",
    categoryLabel: "季節イベント",
    title: "2027 おみくじ",
    description: "ござ吉も入った新年のおみくじ。ラッキーアイテムやホロメン、カラーを日本時間で1日1回占えます。",
    accent: "omikuji",
    meta: "1日1回 / お正月",
    cta: "運勢を占う",
  },
];

// 「〜を覗いてみる」に表示するのは、公開中の一覧3タイトルだけに限定する。
// coming soon や非公開タイトルを games に追加しても、ランダムリンクには混ざらない。
const RANDOM_LINK_GAME_SLUGS = ["/2027nye-bell", "/my-ema", "/holomemory-game"] as const;

const CATEGORIES = [
  { id: "ALL", label: "すべて" },
  { id: "SEASONAL", label: "期間限定" },
  { id: "CREATE", label: "つくる" },
  { id: "MATCH", label: "対戦ゲーム" },
] as const;

function HeroBellIllustration() {
  return (
    <svg viewBox="0 0 440 310" className="hero-svg" aria-hidden="true" role="img">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f1d2e" />
          <stop offset="68%" stopColor="#1f3448" />
          <stop offset="100%" stopColor="#3c505e" />
        </linearGradient>
        <linearGradient id="bellBronze" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6c4922" />
          <stop offset="32%" stopColor="#d9b163" />
          <stop offset="52%" stopColor="#f0d594" />
          <stop offset="76%" stopColor="#9f7236" />
          <stop offset="100%" stopColor="#56381c" />
        </linearGradient>
        <linearGradient id="snowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8eef2" />
          <stop offset="100%" stopColor="#cbd5dc" />
        </linearGradient>
      </defs>

      <rect width="440" height="310" fill="url(#skyGrad)" />
      {/* Subtle ridge silhouettes */}
      <path d="M0 245 L72 196 L142 226 L218 178 L302 218 L376 184 L440 220 L440 310 L0 310 Z" fill="#182738" />
      <path d="M0 258 Q110 238 220 252 T440 246 L440 310 L0 310 Z" fill="url(#snowGrad)" />

      {/* Moon */}
      <circle cx="344" cy="70" r="24" fill="#f7ebd0" />
      <circle cx="344" cy="70" r="38" fill="#f7ebd0" opacity="0.1" />

      {/* Snow dots */}
      <g fill="#ffffff" opacity="0.65">
        <circle cx="62" cy="48" r="1.8" />
        <circle cx="118" cy="84" r="1.2" />
        <circle cx="164" cy="36" r="1.6" />
        <circle cx="288" cy="52" r="1.4" />
        <circle cx="394" cy="112" r="1.8" />
        <circle cx="94" cy="148" r="1.3" />
        <circle cx="364" cy="166" r="1.3" />
        <circle cx="232" cy="42" r="1.1" />
      </g>

      {/* Stone plinth */}
      <rect x="130" y="242" width="184" height="14" fill="#5e6873" />
      <rect x="144" y="232" width="156" height="11" fill="#46505b" />
      <rect x="150" y="226" width="144" height="7" fill="#3a2820" />

      {/* Pavilion posts */}
      <rect x="160" y="114" width="14" height="114" fill="#8b5a36" />
      <rect x="270" y="114" width="14" height="114" fill="#75492b" />
      <rect x="180" y="122" width="9" height="104" fill="#523322" opacity="0.7" />
      <rect x="255" y="122" width="9" height="104" fill="#523322" opacity="0.7" />

      {/* Left cantilever beam + outer portal post */}
      <rect x="74" y="112" width="94" height="11" fill="#7b4c2d" />
      <rect x="78" y="122" width="9" height="132" fill="#633c24" />
      <path d="M87 148 L108 123" stroke="#472a1c" strokeWidth="6" />

      {/* Crossbeams */}
      <rect x="148" y="110" width="148" height="13" fill="#5c3824" />
      <rect x="152" y="218" width="140" height="9" fill="#523222" />

      {/* Roof */}
      <path d="M108 112 L222 52 L336 112 L322 122 L122 122 Z" fill="#2a313a" />
      <path d="M112 112 L222 56 L332 112" fill="none" stroke="#e8eef3" strokeWidth="5" strokeLinejoin="round" />
      <rect x="176" y="48" width="92" height="9" rx="2" fill="#3d4652" />
      <rect x="172" y="45" width="9" height="13" fill="#cfa75c" />
      <rect x="263" y="45" width="9" height="13" fill="#cfa75c" />

      {/* Hanging Bell */}
      <rect x="219" y="122" width="6" height="18" fill="#8f6734" />
      <path d="M206 140 Q222 132 238 140 L246 176 Q254 202 260 210 L184 210 Q190 202 198 176 Z" fill="url(#bellBronze)" />
      <line x1="186" y1="204" x2="258" y2="204" stroke="#f2d998" strokeWidth="2.5" opacity="0.85" />
      <line x1="196" y1="176" x2="248" y2="176" stroke="#f2d998" strokeWidth="1.5" opacity="0.7" />
      <circle cx="195" cy="190" r="4.5" fill="#e7c272" stroke="#6c4922" strokeWidth="1.2" />

      {/* Shumoku (parallel ropes + horizontal timber log) */}
      <g className="hero-shumoku">
        <line x1="98" y1="122" x2="108" y2="188" stroke="#dfd0a8" strokeWidth="2.2" />
        <line x1="142" y1="122" x2="152" y2="188" stroke="#dfd0a8" strokeWidth="2.2" />
        <rect x="82" y="182" width="96" height="14" rx="5" fill="#9c6840" />
        <rect x="169" y="180" width="11" height="18" rx="2" fill="#462b1d" />
        <rect x="80" y="180" width="10" height="18" rx="2" fill="#462b1d" />
        {/* Trailing draw rope */}
        <path d="M84 196 Q76 218 82 234" fill="none" stroke="#dfd0a8" strokeWidth="2" />
        <circle cx="82" cy="236" r="3.5" fill="#dfd0a8" />
      </g>

      {/* Stone lantern */}
      <rect x="318" y="218" width="10" height="30" fill="#5e6873" />
      <rect x="311" y="200" width="24" height="18" rx="2" fill="#3b434d" />
      <rect x="316" y="204" width="14" height="10" fill="#ffd98a" />
      <path d="M306 201 L323 190 L340 201 Z" fill="#4b5561" />
    </svg>
  );
}

function CardArtwork({ accent }: { accent: GameAccent }) {
  if (accent === "bell") {
    return (
      <svg viewBox="0 0 320 156" className="card-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cBell" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6c4922" />
            <stop offset="40%" stopColor="#e2be70" />
            <stop offset="72%" stopColor="#9d7036" />
            <stop offset="100%" stopColor="#5a3b1f" />
          </linearGradient>
        </defs>
        <rect width="320" height="156" fill="#132234" />
        <circle cx="246" cy="40" r="14" fill="#f7e9c7" />
        <path d="M0 128 Q160 112 320 128 L320 156 L0 156 Z" fill="#dfe6ec" />
        <path d="M96 48 L174 18 L252 48" fill="none" stroke="#e8eef3" strokeWidth="4" strokeLinejoin="round" />
        <rect x="128" y="48" width="8" height="80" fill="#8d5d39" />
        <rect x="212" y="48" width="8" height="80" fill="#774c2d" />
        <path d="M161 52 Q174 46 187 52 L194 86 Q200 106 206 114 L142 114 Q148 106 154 86 Z" fill="url(#cBell)" />
        <line x1="78" y1="48" x2="132" y2="48" stroke="#855634" strokeWidth="6" />
        <line x1="90" y1="50" x2="96" y2="96" stroke="#dfd0a8" strokeWidth="1.6" />
        <line x1="118" y1="50" x2="124" y2="96" stroke="#dfd0a8" strokeWidth="1.6" />
        <rect x="78" y="92" width="60" height="9" rx="3" fill="#a26f46" />
        <rect x="132" y="90" width="7" height="13" rx="1" fill="#462b1d" />
        <circle cx="145" cy="96" r="18" fill="none" stroke="#f5d58c" strokeWidth="1.4" opacity="0.45" />
      </svg>
    );
  }
  if (accent === "ema") {
    return (
      <svg viewBox="0 0 320 156" className="card-svg" aria-hidden="true">
        <rect width="320" height="156" fill="#f3ece2" />
        <g opacity="0.35" stroke="#c8b8a2" strokeWidth="1">
          <line x1="0" y1="39" x2="320" y2="39" />
          <line x1="0" y1="78" x2="320" y2="78" />
          <line x1="0" y1="117" x2="320" y2="117" />
        </g>
        {/* Vermilion hanging cord */}
        <path d="M160 12 C145 22 145 36 160 36 C175 36 175 22 160 12 Z" fill="none" stroke="#b34a3a" strokeWidth="3.5" />
        {/* Wooden Ema plaque */}
        <path d="M88 52 L160 28 L232 52 L226 132 Q225 138 218 138 L102 138 Q95 138 94 132 Z" fill="#ebd4a7" stroke="#9e6d43" strokeWidth="5" strokeLinejoin="round" />
        <circle cx="160" cy="44" r="4" fill="#9e6d43" />
        {/* Brush calligraphy suggestion */}
        <text x="160" y="98" textAnchor="middle" fill="#1f4f42" fontFamily="'Shippori Mincho', serif" fontSize="24" fontWeight="700">
          ござ絵馬
        </text>
        <path d="M116 116 Q160 122 204 114" fill="none" stroke="#b34a3a" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        {/* Subtle seal mark */}
        <rect x="200" y="94" width="14" height="14" rx="2" fill="#b34a3a" opacity="0.82" />
      </svg>
    );
  }
  if (accent === "omikuji") {
    return (
      <svg viewBox="0 0 320 156" className="card-svg" aria-hidden="true">
        <rect width="320" height="156" fill="#f3eee2" />
        <circle cx="160" cy="78" r="58" fill="#fffaf0" stroke="#d7bf96" strokeWidth="3" />
        <path d="M130 47h60v62h-60z" fill="#c64f43" />
        <path d="M139 57h42v42h-42z" fill="#fff1d5" />
        <text x="160" y="86" textAnchor="middle" fill="#a94439" fontFamily="serif" fontSize="24" fontWeight="700">吉</text>
        <path d="M85 39l8 15 16 2-12 11 3 16-15-8-15 8 3-16-12-11 16-2zM233 82l6 11 12 2-9 8 2 12-11-6-11 6 2-12-9-8 12-2z" fill="#d0aa62" opacity="0.85" />
      </svg>
    );
  }
  if (accent === "fukuwarai") {
    return (
      <svg viewBox="0 0 320 156" className="card-svg" aria-hidden="true">
        <rect width="320" height="156" fill="#f5ead7" />
        <ellipse cx="160" cy="83" rx="53" ry="58" fill="#edc9a9" stroke="#9b715c" strokeWidth="3" />
        <ellipse cx="139" cy="67" rx="11" ry="7" fill="#fffdf7" stroke="#51372f" strokeWidth="2" transform="rotate(-20 139 67)" />
        <ellipse cx="185" cy="85" rx="11" ry="7" fill="#fffdf7" stroke="#51372f" strokeWidth="2" transform="rotate(22 185 85)" />
        <path d="M155 79l-7 18 16 4" fill="none" stroke="#9d6557" strokeWidth="3" strokeLinecap="round" />
        <path d="M137 112q23-18 44 0" fill="none" stroke="#9f4d54" strokeWidth="5" strokeLinecap="round" />
        <circle cx="254" cy="43" r="12" fill="#d8b56c" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 156" className="card-svg" aria-hidden="true">
      <rect width="320" height="156" fill="#eaf0ec" />
      {/* Left tilted card */}
      <g transform="translate(106 84) rotate(-14)">
        <rect x="-32" y="-44" width="64" height="88" rx="8" fill="#1f4f42" stroke="#ffffff" strokeWidth="3" />
        <rect x="-24" y="-36" width="48" height="72" rx="4" fill="none" stroke="#d8c38c" strokeWidth="1.2" opacity="0.65" />
        <text x="0" y="8" textAnchor="middle" fill="#e9d8a6" fontFamily="'Shippori Mincho', serif" fontSize="22" fontWeight="600">
          K
        </text>
      </g>
      {/* Right tilted card */}
      <g transform="translate(214 84) rotate(14)">
        <rect x="-32" y="-44" width="64" height="88" rx="8" fill="#1f4f42" stroke="#ffffff" strokeWidth="3" />
        <rect x="-24" y="-36" width="48" height="72" rx="4" fill="none" stroke="#d8c38c" strokeWidth="1.2" opacity="0.65" />
        <text x="0" y="8" textAnchor="middle" fill="#e9d8a6" fontFamily="'Shippori Mincho', serif" fontSize="22" fontWeight="600">
          K
        </text>
      </g>
      {/* Center revealed card */}
      <g transform="translate(160 76)">
        <rect x="-35" y="-48" width="70" height="96" rx="9" fill="#ffffff" stroke="#c8d6ce" strokeWidth="2" />
        <rect x="-27" y="-40" width="54" height="80" rx="5" fill="#faf7f0" stroke="#e4dac6" strokeWidth="1" />
        <circle cx="0" cy="-4" r="14" fill="none" stroke="#1f4f42" strokeWidth="2" />
        <circle cx="0" cy="-4" r="5" fill="#b8893c" />
        <line x1="-14" y1="22" x2="14" y2="22" stroke="#8da398" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function PortalHeader() {
  return (
    <header className="portal-header">
      <Link href="/" className="portal-logo">
        <span className="portal-logo-mark portal-header-logo-mark">
          <img src="https://img.suiten.site/Image/kgp-game-logo.png" alt="GAME PORTAL" className="portal-logo-img" width={100} height={100} referrerPolicy="no-referrer" />
        </span>
        <span className="portal-logo-text">
          <strong>かざま隊の集いの場</strong>
          <small>GAME PORTAL</small>
        </span>
      </Link>
      <nav aria-label="メインナビゲーション">
        <a href="#games">ゲーム一覧</a>
        <a href="#about">ポータルについて</a>
        <a href="https://official-kgp.com" target="_blank" rel="noreferrer" className="nav-external">
          公式サイト <ExternalLink size={14} />
        </a>
      </nav>
    </header>
  );
}

function PortalHome() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("ALL");
  const [randomGame] = useState(() => {
    const eligibleGames = games.filter((game) =>
      RANDOM_LINK_GAME_SLUGS.includes(game.slug as (typeof RANDOM_LINK_GAME_SLUGS)[number])
    );
    return eligibleGames[Math.floor(Math.random() * eligibleGames.length)];
  });

  const filtered = useMemo(
    () =>
      games.filter((game) => {
        const needle = query.trim().toLowerCase();
        const matchesText = !needle || `${game.title} ${game.description} ${game.categoryLabel} ${game.meta}`.toLowerCase().includes(needle);
        const matchesCategory = category === "ALL" || game.category === category;
        return matchesText && matchesCategory;
      }),
    [query, category]
  );

  return (
    <div className="portal-shell">
      <PortalHeader />

      <main>
        <section className="portal-hero">
          <div className="portal-hero-copy">
            <p className="portal-eyebrow">KGP GAME PORTAL</p>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              かざま隊の
              <br />
              新たな居場所を
            </motion.h1>
            <p className="portal-lead">
              かざま隊の集いの場が運営する、ブラウザだけで遊べるミニゲーム集です。<br />
              <br />
              季節限定のイベントゲームから、オンライン対戦など。幅広く楽しむことができます。
            </p>
            <div className="portal-hero-actions">
              <a href="#games" className="portal-btn-primary">
                ゲームを選ぶ <ArrowDown size={16} />
              </a>
              <Link href={randomGame.slug} className="portal-btn-text">
                {randomGame.title}を覗いてみる <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <motion.div
            className="portal-hero-visual"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
          >
            <div className="hero-frame">
              <HeroBellIllustration />
              <div className="hero-frame-meta">
                <div>
                  <span className="hero-frame-kicker">注目コンテンツ</span>
                  <strong>{games[0].title}</strong>
                </div>
                <Link href="/2027nye-bell" className="hero-frame-link">
                  開く <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="portal-games" id="games">
          <div className="portal-section-head">
            <div>
              <p className="portal-eyebrow">収録タイトル</p>
              <h2>ゲーム一覧</h2>
            </div>
            <span className="portal-count">{filtered.length} 件表示</span>
          </div>

          <div className="portal-filters">
            <label className="portal-search">
              <Search size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="タイトルやキーワードで絞り込み"
                aria-label="ゲームを検索"
              />
            </label>
            <div className="portal-tabs" role="tablist" aria-label="カテゴリ">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={category === item.id}
                  className={category === item.id ? "active" : ""}
                  onClick={() => setCategory(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="portal-game-grid">
            {filtered.map((game) => {
              const isComingSoon = game.accent === "omikuji" || game.accent === "fukuwarai";
              const cardContent = (
                <>
                  <div className={`game-card-v3-media ${isComingSoon ? "omikuji-release-media" : ""}`}>
                    <CardArtwork accent={game.accent} />
                    {isComingSoon && (
                      <div className="omikuji-release-overlay" aria-label="2027年1月1日解放予定">
                        <strong>🎍 2027年1月1日解放 ✨</strong>
                      </div>
                    )}
                  </div>
                  <div className="game-card-v3-body">
                    <div className="game-card-v3-meta">
                      <span>{game.index} · {game.categoryLabel}</span>
                      <span>{game.meta}</span>
                    </div>
                    <h3>{game.title}</h3>
                    <p>{game.description}</p>
                    <div className="game-card-v3-foot">
                      <span>{game.cta}</span>
                      <ArrowRight size={16} />
                    </div>
                  </div>
                </>
              );
              const cardClassName = `game-card-v3 card-${game.accent}${isComingSoon ? " game-card-v3-coming-soon" : ""}`;

              if (isComingSoon) {
                return (
                  <div key={game.slug} className={cardClassName} aria-disabled="true">
                    {cardContent}
                  </div>
                );
              }

              return (
                <Link key={game.slug} href={game.slug} className={cardClassName}>
                  {cardContent}
                </Link>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="portal-empty">
              <strong>該当するゲームが見つかりませんでした</strong>
              <p>検索キーワードやカテゴリを変更してお試しください。</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("ALL");
                }}
              >
                絞り込みをリセット
              </button>
            </div>
          )}
        </section>

        <section className="portal-about" id="about">
          <div className="portal-about-inner">
            <div>
              <p className="portal-eyebrow">ポータルについて</p>
              <h2>
                かざま隊の集いの場が運営する
                <br />
                ゲームコミュニティの世界...
              </h2>
            </div>
            <div className="portal-about-copy">
              <p>
                特別なアカウント登録やルーム作成なしで、誰でもすぐに遊ぶことができます。また、ブラウザだけで楽しめるミニゲーム集として、季節イベントやオンライン対戦など幅広く提供しています。
              </p>
              <a href="https://official-kgp.com" target="_blank" rel="noreferrer" className="portal-about-link">
                かざま隊の集いの場 公式サイトへ <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="portal-footer">
        <div className="portal-footer-inner">
          <div className="portal-footer-brand">
            <span className="portal-logo-mark portal-footer-brand-mark">
              <img src="https://img.suiten.site/Image/kgp-logo.png" alt="かざま隊の集いの場" className="portal-logo-img" width={100} height={100} referrerPolicy="no-referrer" />
            </span>
            <div className="portal-footer-brand-text">
              <strong>かざま隊の集いの場</strong>
              <span>GAME PORTAL</span>
            </div>
          </div>

          <div className="portal-footer-main">
            <p className="portal-footer-description">
              かざま隊の集いの場が運営するゲームポータルです。
              季節にちなんだゲームや、いつでも楽しめるミニゲームをお届けします。
            </p>
            <div className="portal-footer-actions">
              <a href="https://discord.gg/vykYySsdQe" target="_blank" rel="noreferrer" className="portal-footer-discord">
                Join Server <ExternalLink size={14} />
              </a>
              <a href="https://official-kgp.com" target="_blank" rel="noreferrer" className="portal-footer-official">
                公式サイト <ExternalLink size={14} />
              </a>
            </div>
          </div>

          <div className="portal-footer-bottom">
            <span className="portal-footer-copyright">© 2025 - 2027 かざま隊の集いの場</span>
            <div className="footer-social">
              <a href="https://x.com/official_kgp" target="_blank" rel="noopener noreferrer" aria-label="X">𝕏</a>
              <a href="https://instagram.com/kazamatai-gp" target="_blank" rel="noopener noreferrer" aria-label="Instagram">Instagram</a>
              <a href="https://www.youtube.com/@official_kgp" target="_blank" rel="noopener noreferrer" aria-label="YouTube">YouTube</a>
              <a href="https://note.com/official_kgp" target="_blank" rel="noopener noreferrer" aria-label="note">note</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function Home() {
  const [path] = useLocation();
  if (path === "/2027nye-bell") return <BellGame />;
  if (path === "/my-ema") return <EmaEditor />;
  if (path === "/holomemory-game") return <MemoryGame />;
  if (path === "/2027-omikuji") return <OmikujiGame />;
  if (path === "/holox-fukuwarai") return <HoloXFukuwarai />;
  if (path === "/pc-builder") return <PcBuilder />;
  return <PortalHome />;
}
