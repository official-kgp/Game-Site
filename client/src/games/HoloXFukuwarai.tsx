import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw, RotateCcw, RotateCw, Share2 } from "lucide-react";
import type { PointerEvent as ReactPointerEvent } from "react";
import GameFrame from "./GameFrame";

type PartKind = "eye" | "nose" | "mouth";
type FacePart = {
  id: "left-eye" | "right-eye" | "nose" | "mouth";
  label: string;
  kind: PartKind;
  x: number;
  y: number;
  rotation: number;
  scale: number;
};

const WIDTH = 1000;
const HEIGHT = 720;
const MEMBERS = ["ラプラス・ダークネス", "鷹嶺ルイ", "博衣こより", "沙花叉クロヱ", "風真いろは"];
const DEFAULT_PARTS: FacePart[] = [
  { id: "left-eye", label: "左目", kind: "eye", x: 350, y: 300, rotation: -12, scale: 1 },
  { id: "right-eye", label: "右目", kind: "eye", x: 650, y: 420, rotation: 16, scale: 1 },
  { id: "nose", label: "鼻", kind: "nose", x: 480, y: 390, rotation: 4, scale: 1 },
  { id: "mouth", label: "口", kind: "mouth", x: 560, y: 550, rotation: -18, scale: 1 },
];

function drawPart(context: CanvasRenderingContext2D, part: FacePart) {
  context.save();
  context.translate(part.x, part.y);
  context.rotate(part.rotation * Math.PI / 180);
  context.scale(part.scale, part.scale);
  if (part.kind === "eye") {
    context.fillStyle = "#fffdf7";
    context.beginPath();
    context.ellipse(0, 0, 56, 34, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#51372f";
    context.lineWidth = 6;
    context.stroke();
    context.fillStyle = "#51372f";
    context.beginPath();
    context.ellipse(0, 2, 17, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#fff";
    context.beginPath();
    context.arc(7, -7, 6, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#51372f";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-55, -8);
    context.quadraticCurveTo(0, -52, 55, -8);
    context.stroke();
  } else if (part.kind === "nose") {
    context.fillStyle = "#e9b69b";
    context.strokeStyle = "#9d6557";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-3, -43);
    context.quadraticCurveTo(-9, 5, -31, 29);
    context.quadraticCurveTo(0, 49, 31, 29);
    context.quadraticCurveTo(9, 5, 3, -43);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#b7796d";
    context.beginPath();
    context.ellipse(-13, 30, 5, 3, 0, 0, Math.PI * 2);
    context.ellipse(13, 30, 5, 3, 0, 0, Math.PI * 2);
    context.fill();
  } else {
    context.strokeStyle = "#9f4d54";
    context.lineWidth = 12;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-82, -7);
    context.quadraticCurveTo(-38, -34, 0, 0);
    context.quadraticCurveTo(42, 33, 82, -7);
    context.stroke();
    context.strokeStyle = "#fff4e8";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-43, 14);
    context.quadraticCurveTo(0, 33, 43, 14);
    context.stroke();
  }
  context.restore();
}

function drawFace(canvas: HTMLCanvasElement, member: string, parts: FacePart[], selectedId: FacePart["id"] | null) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvasを利用できません。");
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#f5ead7";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#fffaf0";
  context.fillRect(26, 26, WIDTH - 52, HEIGHT - 52);
  context.strokeStyle = "#d7bf96";
  context.lineWidth = 3;
  context.strokeRect(34, 34, WIDTH - 68, HEIGHT - 68);

  context.textAlign = "center";
  context.fillStyle = "#72563d";
  context.font = "600 28px sans-serif";
  context.fillText(`HoloX 福笑い · ${member}`, WIDTH / 2, 82);

  context.fillStyle = "#edc9a9";
  context.strokeStyle = "#9b715c";
  context.lineWidth = 8;
  context.beginPath();
  context.ellipse(WIDTH / 2, 390, 286, 282, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = "#e8bd9e";
  context.beginPath();
  context.ellipse(210, 400, 38, 62, 0, 0, Math.PI * 2);
  context.ellipse(790, 400, 38, 62, 0, 0, Math.PI * 2);
  context.fill();

  for (const part of parts) {
    drawPart(context, part);
    if (part.id === selectedId) {
      const [halfWidth, halfHeight] = part.kind === "eye" ? [68, 48] : part.kind === "nose" ? [43, 61] : [98, 43];
      context.save();
      context.translate(part.x, part.y);
      context.rotate(part.rotation * Math.PI / 180);
      context.setLineDash([9, 7]);
      context.strokeStyle = "#397a66";
      context.lineWidth = 3;
      context.strokeRect(-halfWidth * part.scale, -halfHeight * part.scale, halfWidth * 2 * part.scale, halfHeight * 2 * part.scale);
      context.restore();
    }
  }
  context.fillStyle = "#947653";
  context.font = "16px sans-serif";
  context.fillText("パーツをドラッグして、ゆかいな顔を作ろう", WIDTH / 2, 680);
}

function shuffledParts(): FacePart[] {
  return DEFAULT_PARTS.map(part => ({
    ...part,
    x: 245 + Math.random() * 510,
    y: 205 + Math.random() * 370,
    rotation: Math.round(Math.random() * 300 - 150),
  }));
}

export default function HoloXFukuwarai() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ id: FacePart["id"]; offsetX: number; offsetY: number } | null>(null);
  const [member, setMember] = useState(MEMBERS[0]);
  const [parts, setParts] = useState(DEFAULT_PARTS);
  const [selectedId, setSelectedId] = useState<FacePart["id"] | null>(null);
  const [error, setError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      drawFace(canvas, member, parts, selectedId);
    } catch (drawError) {
      setError(drawError instanceof Error ? drawError.message : "顔を描画できませんでした。");
    }
  }, [member, parts, selectedId]);

  const getCanvasPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height,
    };
  };

  const startDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(event);
    const hit = [...parts].reverse().find(part => {
      const radius = part.kind === "eye" ? 78 : part.kind === "nose" ? 55 : 105;
      return Math.hypot(point.x - part.x, point.y - part.y) < radius * part.scale;
    });
    if (!hit) {
      setSelectedId(null);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: hit.id, offsetX: point.x - hit.x, offsetY: point.y - hit.y };
    setSelectedId(hit.id);
  };

  const movePart = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const point = getCanvasPoint(event);
    setParts(old => old.map(part => part.id === drag.id
      ? { ...part, x: point.x - drag.offsetX, y: point.y - drag.offsetY }
      : part));
  };

  const finishDrag = () => { dragRef.current = null; };
  const selected = parts.find(part => part.id === selectedId) ?? null;

  const updateSelected = (patch: Partial<FacePart>) => {
    if (!selectedId) return;
    setParts(old => old.map(part => part.id === selectedId ? { ...part, ...patch } : part));
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const anchor = document.createElement("a");
    anchor.download = "holox-fukuwarai.png";
    anchor.href = canvas.toDataURL("image/png");
    anchor.click();
  };

  const shareOnX = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSharing(true);
    setError("");
    setShareMessage("");
    const shareWindow = window.open("about:blank", "_blank");
    if (shareWindow) shareWindow.opener = null;
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(file => file ? resolve(file) : reject(new Error("共有画像を作成できませんでした。")), "image/png");
      });
      const file = new File([blob], "holox-fukuwarai.png", { type: "image/png" });
      const text = [
        "holoXの福笑いをやってみたよ！",
        "",
        "みんなも作って遊ぼう！",
        "https://game.official-kgp.com/holox-fukuwarai",
        "",
        "#かざま隊の集いの場 #2027年",
      ].join("\n");

      if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        shareWindow?.close();
        await navigator.share({ files: [file], title: "holoXの福笑い", text });
        setShareMessage("共有メニューからXを選択して投稿してください。");
        return;
      }

      let copied = false;
      try {
        if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          copied = true;
        }
      } catch {
        copied = false;
      }
      const intent = "https://x.com/intent/post?text=" + encodeURIComponent(text);
      if (shareWindow) shareWindow.location.href = intent;
      else window.location.assign(intent);
      setShareMessage(copied
        ? "Xの投稿画面を開きました。画像はコピー済みです。投稿欄に貼り付けてください。"
        : "Xの投稿画面を開きました。このブラウザでは画像の自動添付に対応していないため、画像はX側で選択してください。");
    } catch (shareError) {
      shareWindow?.close();
      if (shareError instanceof Error && shareError.name === "AbortError") return;
      setError(shareError instanceof Error ? shareError.message : "X共有に失敗しました。");
    } finally {
      setSharing(false);
    }
  };

  return (
    <GameFrame title="HoloX 福笑い" kicker="CREATE · FUKUWARAI" description="顔のパーツを動かして、思わず笑顔になる一枚を作ろう。完成した画像は保存したりXで共有できます。">
      <div className="fukuwarai-game">
        <div className="fukuwarai-workspace">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className="fukuwarai-canvas"
            aria-label={`${member}の名前入り福笑い。顔パーツをドラッグして遊びます`}
            onPointerDown={startDrag}
            onPointerMove={movePart}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          />
          <p className="fukuwarai-hint">目・鼻・口をドラッグして、オリジナルの福笑いを作ろう。</p>
        </div>
        <aside className="fukuwarai-controls">
          <section className="fukuwarai-control-section">
            <h2>メンバー名</h2>
            <select value={member} onChange={event => setMember(event.target.value)}>
              {MEMBERS.map(name => <option key={name}>{name}</option>)}
            </select>
            <p>名前は作品のラベルに表示されます。顔とパーツはオリジナルの汎用デザインです。</p>
          </section>
          {selected && <section className="fukuwarai-control-section">
            <h2>{selected.label}の調整</h2>
            <label className="ema-range-label">回転 <strong>{selected.rotation}°</strong></label>
            <input className="ema-range" type="range" min="-180" max="180" value={selected.rotation} onChange={event => updateSelected({ rotation: Number(event.target.value) })}/>
            <div className="ema-transform-buttons">
              <button type="button" onClick={() => updateSelected({ rotation: selected.rotation - 10 })} aria-label="左に回転"><RotateCcw size={15}/></button>
              <button type="button" onClick={() => updateSelected({ rotation: selected.rotation + 10 })} aria-label="右に回転"><RotateCw size={15}/></button>
            </div>
          </section>}
          <section className="fukuwarai-control-section">
            <h2>あそびかた</h2>
            <ol><li>顔パーツをドラッグして移動</li><li>回転したいパーツを選んで角度調整</li><li>できあがったらPNG保存・X共有</li></ol>
            <button className="ema-secondary-action" type="button" onClick={() => { setParts(shuffledParts()); setSelectedId(null); }}><RefreshCw size={16}/> パーツをシャッフル</button>
          </section>
          <div className="fukuwarai-export">
            <button className="ema-primary-button" type="button" onClick={downloadImage}><Download size={16}/> PNGで保存</button>
            <button className="ema-share-button" type="button" onClick={shareOnX} disabled={sharing}><Share2 size={16}/>{sharing ? "共有準備中…" : "𝕏でシェア"}</button>
          </div>
          {error && <p className="arcade-error" role="alert">{error}</p>}
          {shareMessage && <p className="ema-share-message" role="status">{shareMessage}</p>}
        </aside>
      </div>
    </GameFrame>
  );
}
