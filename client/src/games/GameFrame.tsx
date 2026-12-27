import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Link } from "wouter";

type Props = {
  title: string;
  kicker: string;
  description: string;
  children: ReactNode;
};

export default function GameFrame({ title, kicker, description, children }: Props) {
  return (
    <div className="arcade-shell">
      <header className="arcade-header">
        <Link href="/" className="arcade-brand" aria-label="ゲーム一覧へ戻る">
          <span className="arcade-brand-mark">K</span>
          <span>
            <strong>かざま隊</strong>
            <small>GAME PORTAL</small>
          </span>
        </Link>
        <nav aria-label="ヘッダーナビゲーション">
          <Link href="/">ゲーム一覧</Link>
          <a href="https://official-kgp.com" target="_blank" rel="noreferrer">
            公式サイト <ExternalLink size={13} />
          </a>
        </nav>
      </header>
      <main className="arcade-main">
        <Link href="/" className="arcade-back">
          <ArrowLeft size={15} /> ゲーム一覧へ戻る
        </Link>
        <div className="arcade-page-title">
          <div>
            <p className="arcade-kicker">{kicker}</p>
            <h1>{title}</h1>
            <p className="arcade-desc">{description}</p>
          </div>
        </div>
        {children}
      </main>
      <footer className="arcade-footer">
        <span>かざま隊の集いの場</span>
        <span>© 2027 Kazamatai Community</span>
        <a href="https://official-kgp.com" target="_blank" rel="noreferrer">
          official-kgp.com <ExternalLink size={13} />
        </a>
      </footer>
    </div>
  );
}
