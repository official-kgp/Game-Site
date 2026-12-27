import { useEffect, useState } from "react";
import { CalendarDays, Clover, Sparkles } from "lucide-react";
import GameFrame from "./GameFrame";

type Fortune = {
  name: string;
  weight: number;
  message: string;
  advice: string;
};

type OmikujiResult = {
  fortune: string;
  message: string;
  advice: string;
  luckyItem: string;
  luckyHolomen: string;
  unluckyItem: string;
  luckyColor: string;
  drawnAt: string;
};

type StoredResult = { date: string; result: OmikujiResult };
type OmikujiState = { date: string; result: OmikujiResult | null; error: string };

const STORAGE_KEY = "kgp-omikuji-2027-v1";
const FORTUNES: Fortune[] = [
  { name: "ござ吉", weight: 2, message: "大吉を超える、ござ吉！思い描いたことが大きく前進する年。", advice: "勢いに乗りつつ、周りへの感謝も忘れずに。" },
  { name: "大吉", weight: 14, message: "追い風が吹く一年。新しいことにも思い切って挑戦できそう。", advice: "好機を見つけたら、最初の一歩を大切に。" },
  { name: "吉", weight: 20, message: "積み重ねが実を結ぶ一年。いつもの努力が力になります。", advice: "続けてきた習慣を大切に。" },
  { name: "中吉", weight: 20, message: "うれしい出来事が少しずつ増えていきそう。", advice: "小さな変化にも目を向けてみよう。" },
  { name: "小吉", weight: 16, message: "身近なところに幸運の種が見つかる一年。", advice: "急がず、身の回りを整えるのがおすすめ。" },
  { name: "末吉", weight: 13, message: "後半に向けて運気が上向き。焦らず進めば大丈夫。", advice: "準備を続けて、タイミングを待とう。" },
  { name: "凶", weight: 10, message: "ひと休みが大切なとき。立ち止まることも前進のひとつ。", advice: "予定を詰めすぎず、睡眠と休息を優先しよう。" },
  { name: "大凶", weight: 5, message: "慎重さが味方になる一年。無理をせず足元を確認しよう。", advice: "困ったときは一人で抱えず、誰かに相談を。" },
];
const LUCKY_ITEMS = ["お気に入りのマグカップ", "小さな鈴", "温かいお茶", "新しいノート", "ふわふわのタオル", "青いハンカチ", "お守り", "手帳"];
const UNLUCKY_ITEMS = ["充電の少ないスマートフォン", "締め切り直前の予定", "片方だけの手袋", "冷めた飲み物", "絡まったイヤホン", "寝不足"];
const HOLOMEMS = ["ラプラス・ダークネス", "鷹嶺ルイ", "博衣こより", "沙花叉クロヱ", "風真いろは"];
const COLORS = [
  { name: "若葉色", value: "#5d9272" },
  { name: "空色", value: "#79a9d2" },
  { name: "山吹色", value: "#d2a744" },
  { name: "藤色", value: "#9c83bd" },
  { name: "桃色", value: "#d58191" },
  { name: "白", value: "#e9e4d9" },
];
const START_DATE = "2027-01-01";

function japanDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function pick<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

function drawFortune(): OmikujiResult {
  let roll = Math.random() * FORTUNES.reduce((sum, fortune) => sum + fortune.weight, 0);
  const fortune = FORTUNES.find(item => (roll -= item.weight) < 0) ?? FORTUNES[FORTUNES.length - 1];
  return {
    fortune: fortune.name,
    message: fortune.message,
    advice: fortune.advice,
    luckyItem: pick(LUCKY_ITEMS),
    luckyHolomen: pick(HOLOMEMS),
    unluckyItem: pick(UNLUCKY_ITEMS),
    luckyColor: pick(COLORS).name,
    drawnAt: new Date().toISOString(),
  };
}

function isOmikujiResult(value: unknown): value is OmikujiResult {
  if (!value || typeof value !== "object") return false;
  return "fortune" in value && FORTUNES.some(item => item.name === value.fortune)
    && "message" in value && typeof value.message === "string"
    && "advice" in value && typeof value.advice === "string"
    && "luckyItem" in value && typeof value.luckyItem === "string"
    && "luckyHolomen" in value && typeof value.luckyHolomen === "string"
    && "unluckyItem" in value && typeof value.unluckyItem === "string"
    && "luckyColor" in value && COLORS.some(color => color.name === value.luckyColor)
    && "drawnAt" in value && typeof value.drawnAt === "string";
}

function readStoredResult(today: string): OmikujiState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { date: today, result: null, error: "" };
    const stored: unknown = JSON.parse(raw);
    if (!stored || typeof stored !== "object" || !("date" in stored) || typeof stored.date !== "string" || !("result" in stored)) {
      return { date: today, result: null, error: "保存データを読み取れません。ブラウザーの保存データを確認してください。" };
    }
    if (stored.date !== today) return { date: today, result: null, error: "" };
    if (!isOmikujiResult(stored.result)) {
      return { date: today, result: null, error: "今日のおみくじ保存データが正しくありません。" };
    }
    return { date: today, result: stored.result, error: "" };
  } catch {
    return { date: today, result: null, error: "このブラウザーではおみくじを保存できません。" };
  }
}

export default function OmikujiGame() {
  const [today, setToday] = useState(japanDateKey);
  const [stored, setStored] = useState(() => readStoredResult(today));
  const canDraw = today >= START_DATE;

  useEffect(() => {
    const timer = window.setInterval(() => setToday(japanDateKey()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setStored(readStoredResult(today));
  }, [today]);

  useEffect(() => {
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setStored(readStoredResult(today));
    };
    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, [today]);

  const todayResult = stored.date === today ? stored.result : null;

  const draw = () => {
    if (!canDraw || todayResult) return;
    const latest = readStoredResult(today);
    if (latest.result) {
      setStored(latest);
      return;
    }
    if (latest.error) {
      setStored(latest);
      return;
    }
    const result = drawFortune();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: today, result } satisfies StoredResult));
      setStored({ date: today, result, error: "" });
    } catch {
      setStored({ date: today, result: null, error: "今日の結果を保存できません。ブラウザーの保存領域を有効にしてください。" });
    }
  };

  const luckyColor = todayResult ? COLORS.find(color => color.name === todayResult.luckyColor) : undefined;

  return (
    <GameFrame title="2027 おみくじ" kicker="NEW YEAR · DAILY FORTUNE" description="2027年のお正月運を占おう。おみくじは日本時間で1日1回、結果はこの端末に保存されます。">
      <div className="omikuji-game">
        <div className="omikuji-paper">
          <div className="omikuji-paper-top"><Sparkles size={18}/><span>かざま隊の運だめし</span><Sparkles size={18}/></div>
          {!canDraw ? (
            <div className="omikuji-locked">
              <CalendarDays size={34}/>
              <strong>2027年1月1日から</strong>
              <p>新年になったら、今日の運勢を引けます。</p>
            </div>
          ) : todayResult ? (
            <div className="omikuji-result">
              <span className="omikuji-result-label">あなたの運勢</span>
              <strong className={`omikuji-fortune fortune-${todayResult.fortune === "ござ吉" ? "goza" : todayResult.fortune === "大吉" ? "great" : "normal"}`}>{todayResult.fortune}</strong>
              <p className="omikuji-message">{todayResult.message}</p>
              <p className="omikuji-advice">{todayResult.advice}</p>
              <div className="omikuji-details">
                <div><span>ラッキーアイテム</span><strong>{todayResult.luckyItem}</strong></div>
                <div><span>ラッキーホロメン</span><strong>{todayResult.luckyHolomen}</strong></div>
                <div><span>アンラッキーアイテム</span><strong>{todayResult.unluckyItem}</strong></div>
                <div><span>ラッキーカラー</span><strong><i style={{ backgroundColor: luckyColor?.value ?? "#777" }}/>{todayResult.luckyColor}</strong></div>
              </div>
              <small className="omikuji-date">日本時間 {today} のおみくじ</small>
            </div>
          ) : (
            <div className="omikuji-ready">
              <Clover size={54}/>
              <strong>今年の運勢は？</strong>
              <p>おみくじは1日1回。結果は今日の分として端末に保存されます。</p>
              <button type="button" onClick={draw}>おみくじを引く</button>
            </div>
          )}
        </div>
        {stored.error && <p className="arcade-error" role="alert">{stored.error}</p>}
      </div>
    </GameFrame>
  );
}
