import { useMemo, useRef, useState } from "react";
import GameFrame from "../GameFrame";
import PcWorkbench, { type AssemblyPhase } from "./PcWorkbench";
import {
  CPUS, MOTHERBOARDS, MEMORIES, SSDS, CASES, COOLERS, FANS, PSUS, GPUS,
  type CpuId, type MotherboardId, type CoolerType,
} from "./hardwareCatalog";
import "./pc-builder.css";

type SelectionPhase =
  | "select-motherboard" | "select-cpu" | "select-memory" | "select-ssd"
  | "select-case" | "select-cooler" | "select-fan" | "select-psu" | "select-gpu";
type Phase = SelectionPhase | AssemblyPhase | "cable-management" | "complete";

interface BuildSelection {
  motherboardId: MotherboardId | null;
  cpuId: CpuId | null;
  memoryId: string | null;
  ssdId: string | null;
  caseId: string | null;
  coolerId: string | null;
  fanId: string | null;
  psuId: string | null;
  gpuId: string | null;
}

interface Choice {
  id: string;
  maker: string;
  name: string;
  description: string;
  detail: string;
}

const FLOW_ORDER: Phase[] = [
  "select-motherboard", "select-cpu", "cpu-open", "cpu-place", "cpu-close",
  "select-memory", "memory-install", "select-ssd", "ssd-open", "ssd-film", "ssd-install", "ssd-close",
  "select-case", "board-install", "board-screw", "select-cooler", "cooler-install",
  "select-fan", "fan-install", "select-psu", "psu-install", "psu-cables",
  "select-gpu", "case-turn", "gpu-install", "component-cables", "cable-management", "complete",
];

const INFO: Record<Phase, { title: string; description: string }> = {
  idle: { title: "パーツ選択中", description: "パーツを選択したら、3D作業台で取り付けを続けます。" },
  "select-motherboard": { title: "マザーボードを選ぶ", description: "最初にマザーボードを選びます。選んだ基板の規格を基準に、後続パーツの取り付け位置を決めます。" },
  "select-cpu": { title: "CPUを選ぶ", description: "選択したマザーボードのCPUソケットに対応するCPUを選びます。" },
  "cpu-open": { title: "CPUソケットを開く", description: "ソケットのレバーをクリックしてロックを解除し、ロードプレートを開きます。" },
  "cpu-place": { title: "CPUを配置する", description: "CPUの向きを確認し、ソケットの切り欠きに合わせてドラッグします。" },
  "cpu-close": { title: "CPUを固定する", description: "ロードプレートを戻し、レバーを操作してCPUを固定します。" },
  "select-memory": { title: "メモリを選ぶ", description: "メモリキットを選びます。選択したマザーボードの推奨スロットに2枚取り付けます。" },
  "memory-install": { title: "メモリを取り付ける", description: "A2・B2スロットのラッチを開いてから、メモリを1枚ずつドラッグして差し込みます。" },
  "select-ssd": { title: "SSDを選ぶ", description: "M.2 NVMe SSDを選びます。今回はマザーボードの推奨装着数に合わせて2基取り付けます。" },
  "ssd-open": { title: "M.2ヒートシンクを開く", description: "ヒートシンクの固定ネジを4か所外し、2枚のカバーをタップして開きます。" },
  "ssd-film": { title: "サーマルパッドのフィルムを剥がす", description: "2枚のヒートシンクに付いた保護フィルムを、それぞれドラッグして剥がします。" },
  "ssd-install": { title: "SSDを差し込む", description: "SSDを対応するM.2スロットへドラッグして差し込みます。2基とも取り付けます。" },
  "ssd-close": { title: "ヒートシンクを戻す", description: "2枚のカバーを閉じ、固定ネジを4か所締め直します。" },
  "select-case": { title: "PCケースを選ぶ", description: "ATXマザーボードに対応したケースを選びます。" },
  "board-install": { title: "マザーボードをケースに配置する", description: "マザーボードをケース内のスペーサー位置に合わせてドラッグします。" },
  "board-screw": { title: "マザーボードをネジで固定する", description: "基板のネジ穴を合わせ、四隅のネジをクリックして固定します。" },
  "select-cooler": { title: "CPUクーラーを選ぶ", description: "空冷か水冷を選び、取り付けるCPUクーラーを決めます。" },
  "cooler-install": { title: "CPUクーラーを取り付ける", description: "空冷はヒートシンクをCPU上へ、水冷はラジエーターとポンプヘッドを配置し、固定ネジを締めます。" },
  "select-fan": { title: "ケースファンを選ぶ", description: "ケースに取り付ける120mmファンを選びます。2基を取り付けます。" },
  "fan-install": { title: "ケースファンを取り付ける", description: "ファンをケースの取り付け位置へ1基ずつドラッグします。" },
  "select-psu": { title: "電源ユニットを選ぶ", description: "PC構成に必要な容量を考慮して、電源ユニットを選びます。" },
  "psu-install": { title: "電源ユニットを取り付ける", description: "電源をケースの電源ベイへドラッグし、四隅のネジで固定します。" },
  "psu-cables": { title: "電源側のモジュラー端子を接続する", description: "24ピン・CPU補助電源・GPU補助電源のケーブルを、電源側の対応ソケットへ差し込みます。" },
  "select-gpu": { title: "グラフィックボードを選ぶ", description: "取り付けるGPUを選びます。選択したGPUの補助電源も後で接続します。" },
  "case-turn": { title: "ケースを横倒しにする", description: "3D作業台のケース側面にあるハンドルをタップして、GPUを取り付けやすい向きにします。" },
  "gpu-install": { title: "グラフィックボードを取り付ける", description: "GPUをPCIeスロットへドラッグし、ブラケットの固定ネジを締めます。" },
  "component-cables": { title: "各パーツの電源端子を接続する", description: "ケーブルの反対側を、24ピンATX・CPU補助電源・GPU補助電源・CPUクーラー／ポンプ・ケースファンの各端子へドラッグします。メモリとM.2 SSDに電源ケーブルは不要です。" },
  "cable-management": { title: "ケーブルを整える", description: "接続を確認したら、ケーブル整理ボタンで配線をまとめます。ここだけはワンクリックで完了します。" },
  complete: { title: "組み立て完了！", description: "選択したパーツでPCが完成しました。構成を確認し、完成カードをXでシェアできます。" },
};

const isSelectionPhase = (phase: Phase): phase is SelectionPhase => phase.startsWith("select-");

function choicesFor(phase: SelectionPhase): Choice[] {
  switch (phase) {
    case "select-motherboard":
      return MOTHERBOARDS.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.socket + " / " + item.formFactor + " / " + item.memory }));
    case "select-cpu":
      return CPUS.filter((item) => item.socket === "LGA1851").map((item) => ({ id: item.id, maker: item.maker + " · " + item.family, name: item.name, description: item.detail, detail: item.cores + "コア / " + item.threads + "スレッド / 最大" + item.maxTurboGHz + " GHz" }));
    case "select-memory":
      return MEMORIES.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.capacity + "GB / " + item.modules + "枚組 / " + item.speed }));
    case "select-ssd":
      return SSDS.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.interface + " / " + item.capacity + "TB" }));
    case "select-case":
      return CASES.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.formFactor + "対応" }));
    case "select-cooler":
      return COOLERS.map((item) => ({ id: item.id, maker: item.maker + " · " + (item.type === "air" ? "空冷" : "水冷"), name: item.name, description: item.description, detail: item.cooling }));
    case "select-fan":
      return FANS.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.size + " / 2基取り付け" }));
    case "select-psu":
      return PSUS.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.wattage + "W / " + item.efficiency + " / " + (item.modular ? "フルモジュラー" : "非モジュラー") }));
    case "select-gpu":
      return GPUS.map((item) => ({ id: item.id, maker: item.maker, name: item.name, description: item.description, detail: item.vram + "GB VRAM / 想定消費電力 " + item.power + "W" }));
  }
}

export default function PcBuilder() {
  const [selection, setSelection] = useState<BuildSelection>({
    motherboardId: null, cpuId: null, memoryId: null, ssdId: null, caseId: null,
    coolerId: null, fanId: null, psuId: null, gpuId: null,
  });
  const [phase, setPhase] = useState<Phase>("select-motherboard");
  const [shareOpen, setShareOpen] = useState(false);
  const [nickname, setNickname] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const nicknameRef = useRef<HTMLInputElement>(null);

  const motherboard = MOTHERBOARDS.find((item) => item.id === selection.motherboardId);
  const cpu = CPUS.find((item) => item.id === selection.cpuId);
  const memory = MEMORIES.find((item) => item.id === selection.memoryId);
  const ssd = SSDS.find((item) => item.id === selection.ssdId);
  const pcCase = CASES.find((item) => item.id === selection.caseId);
  const cooler = COOLERS.find((item) => item.id === selection.coolerId);
  const fan = FANS.find((item) => item.id === selection.fanId);
  const psu = PSUS.find((item) => item.id === selection.psuId);
  const gpu = GPUS.find((item) => item.id === selection.gpuId);

  const buildParts = useMemo(() => {
    if (!motherboard || !cpu || !memory || !ssd || !pcCase || !cooler || !fan || !psu || !gpu) return [];
    const m2Count = motherboard.recommendedM2Count;
    return [
      ["マザーボード", motherboard.name + " · " + motherboard.socket],
      ["CPU", cpu.name + " · " + cpu.cores + "コア / " + cpu.threads + "スレッド"],
      ["メモリ", memory.name + " · " + memory.capacity + "GB（" + memory.capacity / memory.modules + "GB×" + memory.modules + "）"],
      ["ストレージ", ssd.name + " × " + m2Count + "基（合計 " + ssd.capacity * m2Count + "TB）"],
      ["PCケース", pcCase.name],
      ["CPUクーラー", cooler.name + " · " + cooler.cooling],
      ["ケースファン", fan.name + " × 2基"],
      ["電源", psu.name],
      ["GPU", gpu.name + " · " + gpu.vram + "GB VRAM"],
    ] as [string, string][];
  }, [motherboard, cpu, memory, ssd, pcCase, cooler, fan, psu, gpu]);

  const choices = isSelectionPhase(phase) ? choicesFor(phase) : [];
  const flowStep = FLOW_ORDER.indexOf(phase) + 1;
  const workbenchPhase: AssemblyPhase = phase === "complete"
    ? "complete"
    : phase === "cable-management"
      ? "cable-management"
      : isSelectionPhase(phase)
        ? "idle"
        : phase;

  const choosePart = (id: string) => {
    setSelection((current) => {
      switch (phase) {
        case "select-motherboard": return { ...current, motherboardId: id as MotherboardId };
        case "select-cpu": return { ...current, cpuId: id as CpuId };
        case "select-memory": return { ...current, memoryId: id };
        case "select-ssd": return { ...current, ssdId: id };
        case "select-case": return { ...current, caseId: id };
        case "select-cooler": return { ...current, coolerId: id };
        case "select-fan": return { ...current, fanId: id };
        case "select-psu": return { ...current, psuId: id };
        case "select-gpu": return { ...current, gpuId: id };
        default: return current;
      }
    });
    const nextPhase: Record<SelectionPhase, Phase> = {
      "select-motherboard": "select-cpu",
      "select-cpu": "cpu-open",
      "select-memory": "memory-install",
      "select-ssd": "ssd-open",
      "select-case": "board-install",
      "select-cooler": "cooler-install",
      "select-fan": "fan-install",
      "select-psu": "psu-install",
      "select-gpu": "case-turn",
    };
    if (isSelectionPhase(phase)) setPhase(nextPhase[phase]);
  };

  const openShareForm = () => {
    setShareOpen(true);
    window.setTimeout(() => nicknameRef.current?.focus(), 30);
  };

  const shareBuild = async () => {
    const name = nickname.trim();
    if (!name || buildParts.length === 0 || shareBusy) return;
    setShareBusy(true);
    setShareNotice("");
    // Reserve the X tab synchronously in the click handler for browsers that need a fallback.
    const tweetWindow = window.open("about:blank", "_blank");

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 675;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("画像を生成できませんでした。");

      const background = ctx.createLinearGradient(0, 0, 1200, 675);
      background.addColorStop(0, "#f7faf8");
      background.addColorStop(1, "#dce8e2");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 1200, 675);

      ctx.fillStyle = "#1d4939";
      ctx.font = "700 25px sans-serif";
      ctx.fillText("KGP PC BUILDER  /  MY BUILD", 72, 72);
      ctx.fillStyle = "#17251f";
      ctx.font = "700 48px sans-serif";
      const title = name + " が組み立てたPC";
      ctx.fillText(title.length > 22 ? title.slice(0, 21) + "…" : title, 72, 145);
      ctx.fillStyle = "#607269";
      ctx.font = "23px sans-serif";
      ctx.fillText("パーツ選びから取り付けまで、自分で組み立てました。", 72, 190);

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(60, 230, 1080, 350, 24);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(80, 250, 430, 300, 18);
      ctx.clip();
      const workbenchCanvas = document.querySelector<HTMLCanvasElement>(".pc-workbench canvas");
      if (workbenchCanvas) {
        try {
          const scale = Math.min(430 / workbenchCanvas.width, 300 / workbenchCanvas.height);
          const width = workbenchCanvas.width * scale;
          const height = workbenchCanvas.height * scale;
          ctx.drawImage(workbenchCanvas, 80 + (430 - width) / 2, 250 + (300 - height) / 2, width, height);
        } catch {
          ctx.fillStyle = "#e9efeb";
          ctx.fillRect(80, 250, 430, 300);
          ctx.fillStyle = "#527b68";
          ctx.font = "700 24px sans-serif";
          ctx.fillText("3D BUILD PREVIEW", 118, 395);
          ctx.font = "18px sans-serif";
          ctx.fillStyle = "#607269";
          ctx.fillText("PC Builder", 118, 430);
        }
      }
      ctx.restore();

      const fit = (value: string, maxWidth: number) => {
        let text = value;
        while (text.length > 3 && ctx.measureText(text).width > maxWidth) text = text.slice(0, -2) + "…";
        return text;
      };
      buildParts.forEach((part, index) => {
        const y = 260 + index * 34;
        ctx.fillStyle = "#718078";
        ctx.font = "14px sans-serif";
        ctx.fillText(part[0], 545, y);
        ctx.fillStyle = "#17251f";
        ctx.font = "600 17px sans-serif";
        ctx.fillText(fit(part[1], 555), 545, y + 19);
        if (index < buildParts.length - 1) {
          ctx.strokeStyle = "#edf1ee";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(545, y + 25);
          ctx.lineTo(1110, y + 25);
          ctx.stroke();
        }
      });
      ctx.fillStyle = "#1d4939";
      ctx.font = "600 20px sans-serif";
      ctx.fillText("game.official-kgp.com/pc-builder", 72, 630);

      // Convert the generated canvas to a File synchronously, before invoking
      // Web Share so the browser's transient user activation is still available.
      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const blob = new Blob([bytes], { type: "image/png" });

      const postText =
        name + " が組み立てたPC！\n" +
        cpu?.name + " / " + gpu?.name + " / " + memory?.capacity + "GB / " +
        (ssd ? ssd.capacity * (motherboard?.recommendedM2Count ?? 2) : 0) + "TB\n" +
        "自分でPCを組み立ててみよう！\nhttps://game.official-kgp.com/pc-builder";
      const file = new File([blob], "kgp-pc-build.png", { type: "image/png" });

      // Native file sharing can pass the generated image and text to X when X
      // is available as a share target on the user's device.
      const supportsFileShare =
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (supportsFileShare) {
        try {
          await navigator.share({ files: [file], title, text: postText });
          tweetWindow?.close();
          setShareNotice("共有メニューを開きました。共有先にXを選ぶと、画像と本文をまとめて投稿できます。");
          setShareOpen(false);
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            tweetWindow?.close();
            setShareNotice("共有をキャンセルしました。");
            return;
          }
          // Fall through to clipboard + X composer if native sharing fails.
        }
      }

      let imageCopied = false;
      try {
        if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          imageCopied = true;
        }
      } catch {
        imageCopied = false;
      }

      const tweetUrl = "https://x.com/intent/post?text=" + encodeURIComponent(postText);
      if (tweetWindow) {
        tweetWindow.location.href = tweetUrl;
      } else {
        window.location.assign(tweetUrl);
      }

      setShareNotice(
        imageCopied
          ? "Xの投稿画面を開きました。画像はクリップボードにコピー済みです。投稿欄で Ctrl+V（スマートフォンでは長押ししてペースト）すると添付できます。"
          : "Xの投稿画面を開きました。このブラウザでは画像の自動共有・コピーに対応していないため、画像添付はできません。"
      );
      setShareOpen(false);
    } catch (error) {
      tweetWindow?.close();
      setShareNotice(error instanceof Error ? error.message : "共有画像の作成に失敗しました。");
    } finally {
      setShareBusy(false);
    }
  };

  const info = INFO[phase];
  const percent = Math.round((flowStep / FLOW_ORDER.length) * 100);
  const coolerType: CoolerType = cooler?.type ?? "air";
  const showWorkbench = Boolean(motherboard && cpu);

  return (
    <GameFrame title="自作PCを組み立てよう" kicker="PC BUILDER · ASSEMBLY" description="パーツを選び、実際に操作しながらPCを組み立てよう。">
      <main className="pc-builder-page">
        <header className="pc-builder-intro">
          <div>
            <span className="pc-builder-step">PC ASSEMBLY · STEP {flowStep} / {FLOW_ORDER.length}</span>
            <h2>{info.title}</h2>
          </div>
          <p>{info.description}</p>
          <div className="pc-progress-track"><i style={{ width: percent + "%" }} /></div>
        </header>

        {isSelectionPhase(phase) && (
          <section className="pc-selection-section">
            <div className="pc-selection-heading">
              <div>
                <span className="pc-builder-step">PART SELECTOR</span>
                <h3>使用するパーツを選択</h3>
              </div>
              <p>選択すると次の取り付け工程へ進みます。取り付けは3D作業台で行います。</p>
            </div>
            <div className="pc-product-grid">
              {choices.map((item) => (
                <button className="pc-product-card" key={item.id} onClick={() => choosePart(item.id)}>
                  <span className="pc-product-maker">{item.maker}</span>
                  <strong>{item.name}</strong>
                  <span>{item.description}</span>
                  <small>{item.detail}</small>
                  <b>このパーツを選択 <span>→</span></b>
                </button>
              ))}
            </div>
          </section>
        )}

        {showWorkbench && (
          <section className="pc-assembly-layout">
            <div className="pc-workbench-panel">
              <div className="pc-workbench-heading">
                <span>ASSEMBLY WORKBENCH</span>
                <strong>{motherboard?.name}</strong>
                <small>{cpu?.name}</small>
              </div>
              <PcWorkbench
                motherboardId={motherboard!.id}
                cpuId={cpu!.id}
                phase={workbenchPhase}
                coolerType={coolerType}
                visuals={{
                  memoryColor: memory?.color ?? "#343b42",
                  ssdColor: ssd?.color ?? "#34443c",
                  caseColor: pcCase?.color ?? "#4b555b",
                  coolerColor: cooler?.color ?? "#737e83",
                  fanColor: fan?.color ?? "#252c31",
                  psuColor: psu?.color ?? "#252a2e",
                  gpuColor: gpu?.color ?? "#343b40",
                }}
                onPhaseChange={(next) => setPhase(next as Phase)}
              />
              <div className="pc-workbench-hint">
                ドラッグ：パーツを移動 / タップ：レバー・ラッチ・ネジを操作 / 空白をドラッグ：視点を回転 / ホイール：拡大・縮小
              </div>
            </div>

            <aside className="pc-instruction-card">
              <span className="pc-builder-step">ASSEMBLY GUIDE · {flowStep} / {FLOW_ORDER.length}</span>
              <h3>{info.title}</h3>
              <p>{info.description}</p>

              <div className="pc-installed-list">
                <strong>選択・取り付け済みパーツ</strong>
                {motherboard && <span><i className="is-installed" />{motherboard.name}</span>}
                {cpu && <span><i className={FLOW_ORDER.indexOf(phase) >= FLOW_ORDER.indexOf("select-memory") ? "is-installed" : ""} />{cpu.name}</span>}
                {memory && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("memory-install") ? "is-installed" : ""} />{memory.name}</span>}
                {ssd && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("ssd-close") ? "is-installed" : ""} />{ssd.name} × {motherboard?.recommendedM2Count ?? 2}</span>}
                {pcCase && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("board-screw") ? "is-installed" : ""} />{pcCase.name}</span>}
                {cooler && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("cooler-install") ? "is-installed" : ""} />{cooler.name}</span>}
                {fan && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("fan-install") ? "is-installed" : ""} />{fan.name} × 2</span>}
                {psu && <span><i className={FLOW_ORDER.indexOf(phase) > FLOW_ORDER.indexOf("psu-cables") ? "is-installed" : ""} />{psu.name}</span>}
                {gpu && <span><i className={FLOW_ORDER.indexOf(phase) >= FLOW_ORDER.indexOf("component-cables") ? "is-installed" : ""} />{gpu.name}</span>}
              </div>

              {phase === "cable-management" && (
                <button className="pc-next-button pc-organize-button" onClick={() => setPhase("complete")}>
                  <span>ワンクリックでケーブルを整理</span><span>→</span>
                </button>
              )}

              {phase === "complete" && (
                <div className="pc-spec-summary">
                  <strong>完成したPCの構成</strong>
                  <dl>
                    {buildParts.map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                  <div className="pc-share-area">
                    <p>完成画像・投稿本文・PC BuilderのリンクをまとめてXへ共有します。対応ブラウザでは共有先にXを選ぶだけで画像も添付できます。</p>
                    <button className="pc-next-button" onClick={openShareForm}>完成したPCをXでシェア</button>
                    {shareNotice && <p className="pc-share-notice">{shareNotice}</p>}
                    {shareOpen && (
                      <div className="pc-share-form">
                        <label htmlFor="pc-builder-nickname">画像に表示するニックネーム（表示名）</label>
                        <input
                          ref={nicknameRef}
                          id="pc-builder-nickname"
                          value={nickname}
                          maxLength={24}
                          placeholder="例：Suiten"
                          onChange={(event) => setNickname(event.target.value)}
                        />
                        <small>ニックネームは完成画像にのみ表示します。対応ブラウザでは共有メニューからXへ画像と本文を渡します。それ以外のブラウザでは画像をコピーしてXを開くので、投稿欄に貼り付けてください。</small>
                        <button className="pc-next-button" disabled={!nickname.trim() || shareBusy} onClick={shareBuild}>
                          {shareBusy ? "画像を作成中…" : "画像付きでXに共有"}
                        </button>
                        <button className="pc-share-cancel" onClick={() => setShareOpen(false)}>キャンセル</button>
                      </div>
                    )}
                    <button className="pc-next-button pc-restart-button" onClick={() => window.location.reload()}>もう一度組み立てる</button>
                  </div>
                </div>
              )}
              <small>※パーツの形状は組み立て体験用の簡易3Dモデルです。KGP SELECT表記のパーツはシミュレーター用の構成選択肢です。</small>
            </aside>
          </section>
        )}
      </main>
    </GameFrame>
  );
}
