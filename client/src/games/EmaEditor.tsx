import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, Eraser, Frame, ImagePlus, MousePointer2, PenLine, Plus, Redo2, RotateCcw, Trash2, Type, Undo2 } from "lucide-react";
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from "react";
import GameFrame from "./GameFrame";

type Point = { x: number; y: number };
type Stroke = { id: string; points: Point[]; color: string; width: number; erase: boolean };
type Layer = {
  id: string;
  type: "text" | "image";
  text?: string;
  src?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  frame: "plain" | "white" | "gold" | "flower";
};

type Snapshot = { strokes: Stroke[]; layers: Layer[] };

const WIDTH = 1000;
const HEIGHT = 700;
const COLORS = ["#294b45", "#9b5143", "#c17a36", "#425d91", "#2d2d34"];
const FRAMES: Layer["frame"][] = ["plain", "white", "gold", "flower"];

export default function EmaEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const draggingRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number } | null>(null);
  const historyRef = useRef<Snapshot[]>([]);
  const futureRef = useRef<Snapshot[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<"select" | "pen" | "eraser">("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [penWidth, setPenWidth] = useState(7);
  const [wish, setWish] = useState("2027年も、笑顔いっぱいの一年に！");
  const [imageError, setImageError] = useState("");
  const [exporting, setExporting] = useState(false);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const snapshot = () => ({ strokes: strokes.map(stroke => ({ ...stroke, points: [...stroke.points] })), layers: layers.map(layer => ({ ...layer })) });
  const saveHistory = () => {
    historyRef.current = [...historyRef.current.slice(-39), snapshot()];
    futureRef.current = [];
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    for (const stroke of strokes) {
      if (stroke.points.length === 0) continue;
      context.save();
      context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
      context.strokeStyle = stroke.color;
      context.lineWidth = stroke.width;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(stroke.points[0].x, stroke.points[0].y);
      if (stroke.points.length === 1) context.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y + 0.1);
      else for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y);
      context.stroke();
      context.restore();
    }
  }, [strokes]);

  useEffect(() => () => {
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
    objectUrlsRef.current.clear();
  }, []);

  const undo = () => {
    const previous = historyRef.current.pop();
    if (!previous) return;
    futureRef.current = [...futureRef.current, snapshot()];
    setStrokes(previous.strokes);
    setLayers(previous.layers);
    setSelectedId(null);
  };

  const redo = () => {
    const next = futureRef.current.pop();
    if (!next) return;
    historyRef.current = [...historyRef.current, snapshot()];
    setStrokes(next.strokes);
    setLayers(next.layers);
    setSelectedId(null);
  };

  const getPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(WIDTH, (event.clientX - rect.left) * WIDTH / rect.width)),
      y: Math.max(0, Math.min(HEIGHT, (event.clientY - rect.top) * HEIGHT / rect.height)),
    };
  };

  const drawStart = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (tool === "select") return;
    event.preventDefault();
    saveHistory();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPoint(event);
    const stroke: Stroke = {
      id: crypto.randomUUID(),
      points: [point],
      color,
      width: tool === "eraser" ? Math.max(25, penWidth * 4) : penWidth,
      erase: tool === "eraser",
    };
    activeStrokeRef.current = stroke;

    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    context.save();
    context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.width;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.1, point.y + 0.1);
    context.stroke();
    context.restore();
  };

  const drawMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    const point = getPoint(event);
    const previous = stroke.points[stroke.points.length - 1];
    stroke.points.push(point);

    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    context.save();
    context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.width;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    context.restore();
  };

  const drawEnd = () => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    activeStrokeRef.current = null;
    setStrokes(old => [...old, { ...stroke, points: [...stroke.points] }]);
  };

  const addText = () => {
    const value = wish.trim();
    if (!value) return;
    saveHistory();
    const layer: Layer = { id: crypto.randomUUID(), type: "text", text: value.slice(0, 48), x: 50, y: 42, scale: 1, rotation: -3, frame: "plain" };
    setLayers(old => [...old, layer]);
    setSelectedId(layer.id);
    setTool("select");
  };

  const addImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    if (layers.some(layer => layer.type === "image")) {
      setImageError("画像は1枚まで追加できます。先に現在の画像を削除してください。");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setImageError("画像は10MB以下のファイルを選んでください。");
      return;
    }
    saveHistory();
    const objectUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(objectUrl);
    const layer: Layer = { id: crypto.randomUUID(), type: "image", src: objectUrl, x: 50, y: 66, scale: 1, rotation: 0, frame: "white" };
    setLayers(old => [...old, layer]);
    setSelectedId(layer.id);
    setTool("select");
    setImageError("");
  };

  const startDragLayer = (event: ReactPointerEvent<HTMLDivElement>, layer: Layer) => {
    if (tool !== "select") return;
    event.stopPropagation();
    event.preventDefault();
    saveHistory();
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = { id: layer.id, startX: event.clientX, startY: event.clientY, originX: layer.x, originY: layer.y };
    setSelectedId(layer.id);
  };

  const moveLayer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    const dx = (event.clientX - drag.startX) / rect.width * 100;
    const dy = (event.clientY - drag.startY) / rect.height * 100;
    setLayers(old => old.map(layer => layer.id === drag.id
      ? { ...layer, x: Math.max(5, Math.min(95, drag.originX + dx)), y: Math.max(5, Math.min(95, drag.originY + dy)) }
      : layer));
  };

  const finishDrag = () => { draggingRef.current = null; };

  const updateSelected = (patch: Partial<Layer>) => {
    if (!selectedId) return;
    saveHistory();
    setLayers(old => old.map(layer => layer.id === selectedId ? { ...layer, ...patch } : layer));
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    saveHistory();
    setLayers(old => old.filter(layer => layer.id !== selectedId));
    setSelectedId(null);
  };

  const clearAll = () => {
    if (!strokes.length && !layers.length) return;
    saveHistory();
    setStrokes([]);
    setLayers([]);
    setSelectedId(null);
  };

  const moveLayerOrder = (direction: -1 | 1) => {
    if (!selectedId) return;
    saveHistory();
    setLayers(old => {
      const index = old.findIndex(layer => layer.id === selectedId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= old.length) return old;
      const next = [...old];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const exportPng = async () => {
    setExporting(true);
    try {
      const output = document.createElement("canvas");
      output.width = WIDTH;
      output.height = HEIGHT;
      const context = output.getContext("2d");
      if (!context) throw new Error("Canvasを利用できません。");
      context.fillStyle = "#f3e5c8";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.fillStyle = "#b56b4d";
      context.fillRect(0, 38, WIDTH, 15);
      context.fillStyle = "#8c5a45";
      context.font = "600 21px serif";
      context.fillText("かざま隊の絵馬", 35, 29);
      const drawing = canvasRef.current;
      if (drawing) context.drawImage(drawing, 0, 0);

      for (const layer of layers) {
        const x = layer.x / 100 * WIDTH;
        const y = layer.y / 100 * HEIGHT;
        context.save();
        context.translate(x, y);
        context.rotate(layer.rotation * Math.PI / 180);
        context.scale(layer.scale, layer.scale);
        if (layer.type === "text") {
          context.fillStyle = "#294b45";
          context.font = "bold 42px 'Noto Sans JP', sans-serif";
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.shadowColor = "#6e4b3018";
          context.shadowBlur = 4;
          context.fillText(layer.text ?? "", 0, 0, 780);
        } else if (layer.src) {
          const image = new Image();
          await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error("画像を書き出せませんでした。"));
            image.src = layer.src!;
          });
          const maxWidth = 265;
          const maxHeight = 225;
          const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
          const width = image.width * scale;
          const height = image.height * scale;
          if (layer.frame !== "plain") {
            context.fillStyle = layer.frame === "gold" ? "#d4ad68" : "#fffdf6";
            context.fillRect(-width / 2 - 12, -height / 2 - 12, width + 24, height + 24);
            context.strokeStyle = layer.frame === "flower" ? "#c77b75" : "#ddcfb6";
            context.lineWidth = layer.frame === "flower" ? 5 : 2;
            context.strokeRect(-width / 2 - 8, -height / 2 - 8, width + 16, height + 16);
          }
          context.drawImage(image, -width / 2, -height / 2, width, height);
        }
        context.restore();
      }

      const anchor = document.createElement("a");
      anchor.download = "kgp-ema-2027.png";
      anchor.href = output.toDataURL("image/png");
      anchor.click();
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "PNGを書き出せませんでした。");
    } finally {
      setExporting(false);
    }
  };

  const selected = layers.find(layer => layer.id === selectedId) ?? null;

  return (
    <GameFrame title="わたしの絵馬 2027" kicker="CREATE · MAKE IT YOURS" description="文字も、写真も、手描きも。自分だけの願いを一枚の絵馬に重ねて、SNSでシェアしよう。">
      <div className="ema-editor">
        <div className="ema-workspace">
          <div className="ema-toolbar">
            <div className="ema-tool-group">
              <button className={tool === "select" ? "selected" : ""} onClick={() => setTool("select")} title="選択・移動"><MousePointer2 size={17}/><span>選択</span></button>
              <button className={tool === "pen" ? "selected" : ""} onClick={() => setTool("pen")} title="ペン"><PenLine size={17}/><span>ペン</span></button>
              <button className={tool === "eraser" ? "selected" : ""} onClick={() => setTool("eraser")} title="消しゴム"><Eraser size={17}/><span>消しゴム</span></button>
            </div>
            <div className="ema-history-group">
              <button onClick={undo} disabled={historyRef.current.length === 0} title="元に戻す"><Undo2 size={16}/></button>
              <button onClick={redo} disabled={futureRef.current.length === 0} title="やり直す"><Redo2 size={16}/></button>
            </div>
          </div>

          <div className={`ema-sheet-wrap tool-${tool}`}>
            <div className="ema-sheet" ref={sheetRef}>
              <div className="ema-top-ribbon">かざま隊の絵馬</div>
              <div className="ema-string" />
              <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={drawEnd} onPointerCancel={drawEnd}/>
              {layers.map(layer => <div
                key={layer.id}
                className={`ema-object ${layer.type === "text" ? "ema-text-object" : "ema-image-object"} ${layer.frame === "white" ? "frame-white" : ""} ${layer.frame === "gold" ? "frame-gold" : ""} ${layer.frame === "flower" ? "frame-flower" : ""} ${selectedId === layer.id ? "is-selected" : ""}`}
                style={{ left: layer.x + "%", top: layer.y + "%", transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scale(${layer.scale})` }}
                onPointerDown={event => startDragLayer(event, layer)}
                onPointerMove={moveLayer}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onClick={() => setSelectedId(layer.id)}
              >
                {layer.type === "text" ? <span>{layer.text}</span> : <img src={layer.src} alt="追加した画像"/>}
              </div>)}
              <div className="ema-bottom-stamp">WISH FOR 2027 <span>✦</span></div>
            </div>
          </div>
          <div className="ema-canvas-hint">{tool === "pen" ? "キャンバスをなぞって描こう" : tool === "eraser" ? "消したい線をなぞろう" : "文字や画像を選択してドラッグで移動"}</div>
        </div>

        <aside className="ema-side-panel">
          <section className="ema-control-section">
            <h3><Type size={16}/> 文字を追加</h3>
            <textarea value={wish} onChange={event => setWish(event.target.value)} maxLength={48} rows={2} aria-label="絵馬に追加する文字"/>
            <button className="ema-primary-button" onClick={addText} disabled={!wish.trim()}><Plus size={16}/> 文字を配置</button>
          </section>
          <section className="ema-control-section">
            <h3><ImagePlus size={16}/> 画像を追加</h3>
            <label className={`ema-upload ${layers.some(layer => layer.type === "image") ? "is-disabled" : ""}`}><ImagePlus size={17}/><span>{layers.some(layer => layer.type === "image") ? "画像は追加済み" : "写真を1枚選ぶ"}</span><input type="file" accept="image/*" onChange={addImage} disabled={layers.some(layer => layer.type === "image")}/></label>
            <p className="ema-help">JPEG・PNG・WebP / 10MBまで</p>
          </section>
          <section className="ema-control-section">
            <h3><PenLine size={16}/> ペンの設定</h3>
            <div className="ema-color-list">{COLORS.map(value => <button key={value} className={color === value ? "active" : ""} style={{ background: value }} onClick={() => setColor(value)} aria-label={`色 ${value}`}/>)}</div>
            <label className="ema-range-label">太さ <strong>{penWidth}px</strong></label>
            <input className="ema-range" type="range" min="2" max="18" value={penWidth} onChange={event => setPenWidth(Number(event.target.value))}/>
          </section>
          {selected && <section className="ema-control-section ema-selected-panel">
            <h3><MousePointer2 size={16}/> 選択中のオブジェクト</h3>
            {selected.type === "text" && <label className="ema-label">テキスト<input value={selected.text ?? ""} onFocus={saveHistory} onChange={event => setLayers(old => old.map(layer => layer.id === selected.id ? { ...layer, text: event.target.value } : layer))}/></label>}
            <label className="ema-range-label">サイズ <strong>{Math.round(selected.scale * 100)}%</strong></label>
            <input className="ema-range" type="range" min="60" max="170" value={Math.round(selected.scale * 100)} onChange={event => updateSelected({ scale: Number(event.target.value) / 100 })}/>
            <label className="ema-range-label">回転 <strong>{selected.rotation}°</strong></label>
            <input className="ema-range" type="range" min="-30" max="30" value={selected.rotation} onChange={event => updateSelected({ rotation: Number(event.target.value) })}/>
            {selected.type === "image" && <div className="ema-frame-options"><span>フレーム</span>{FRAMES.map(frame => <button key={frame} className={selected.frame === frame ? "active" : ""} onClick={() => updateSelected({ frame })}><Frame size={15}/>{frame === "plain" ? "なし" : frame === "white" ? "白" : frame === "gold" ? "金" : "花"}</button>)}</div>}
            <div className="ema-layer-actions"><button onClick={() => moveLayerOrder(1)} title="前面へ"><ArrowUp size={15}/></button><button onClick={() => moveLayerOrder(-1)} title="背面へ"><ArrowDown size={15}/></button><button onClick={deleteSelected} className="delete"><Trash2 size={15}/> 削除</button></div>
          </section>}
          <section className="ema-export-section">
            <button className="ema-primary-button" onClick={exportPng} disabled={exporting}><Download size={17}/>{exporting ? "書き出し中…" : "PNGで保存"}</button>
            <a className="ema-share-button" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("私の2027年の絵馬はこんな感じ！！ みんなも作ってみよう！")}&url=${encodeURIComponent(window.location.origin + "/my-ema")}`} target="_blank" rel="noreferrer">𝕏 でシェアする</a>
            <button className="ema-clear-button" onClick={clearAll}><RotateCcw size={15}/> すべてクリア</button>
          </section>
          {imageError && <p className="arcade-error" role="alert">{imageError}</p>}
        </aside>
      </div>
    </GameFrame>
  );
}
