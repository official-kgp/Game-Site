import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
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
        <Link href="/" className="arcade-brand" aria-label="ゲームポータルへ戻る">
          <span className="arcade-brand-mark">K</span>
          <span><strong>かざま隊 GAME PORTAL</strong><small>PLAY · CREATE · CONNECT</small></span>
        </Link>
        <nav><Link href="/">ゲーム一覧</Link><a href="https://official-kgp.com" target="_blank" rel="noreferrer">コミュニティ <ExternalLink size={13}/></a></nav>
      </header>
      <main className="arcade-main">
        <Link href="/" className="arcade-back"><ArrowLeft size={15}/> ゲーム一覧へ戻る</Link>
        <div className="arcade-page-title">
          <div><p className="arcade-kicker"><Sparkles size={14}/>{kicker}</p><h1>{title}</h1><p>{description}</p></div>
          <span className="arcade-live"><i/> READY TO PLAY</span>
        </div>
        {children}
      </main>
      <footer className="arcade-footer"><span>かざま隊の集いの場</span><span>好きな時間を、遊びに変えよう。</span><a href="https://official-kgp.com" target="_blank" rel="noreferrer">OFFICIAL COMMUNITY <ExternalLink size={12}/></a></footer>
    </div>
  );
}
