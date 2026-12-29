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
      <header className="portal-header">
        <Link href="/" className="portal-logo" aria-label="ゲーム一覧へ戻る">
          <span className="portal-logo-mark portal-header-logo-mark">
            <img
              src="https://img.suiten.site/Image/kgp-game-logo.png"
              alt="GAME PORTAL"
              className="portal-logo-img"
              width={100}
              height={100}
              referrerPolicy="no-referrer"
            />
          </span>
          <span className="portal-logo-text">
            <strong>かざま隊の集いの場</strong>
            <small>GAME PORTAL</small>
          </span>
        </Link>
        <nav aria-label="メインナビゲーション">
          <Link href="/#games">ゲーム一覧</Link>
          <Link href="/#about">ポータルについて</Link>
          <a href="https://official-kgp.com" target="_blank" rel="noreferrer" className="nav-external">
            公式サイト <ExternalLink size={14} />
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
                Join <ExternalLink size={14} />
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
