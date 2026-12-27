import { useState } from "react";
import GameFrame from "../GameFrame";
import PcWorkbench, { type AssemblyPhase } from "./PcWorkbench";
import { CPUS, MOTHERBOARDS, type CpuId, type MotherboardId } from "./hardwareCatalog";
import "./pc-builder.css";

type SetupPhase = "select-motherboard" | "select-cpu" | AssemblyPhase;

const HELP: Record<SetupPhase, string> = {
  "select-motherboard": "最初にマザーボードを選びましょう。基板の規格とCPUソケットを確認できます。",
  "select-cpu": "次にCPUを選択します。選んだマザーボードと同じLGA1851対応製品が表示されます。",
  "board-selected": "CPUを選択してください。",
  "cpu-selected": "ソケットレバーをタップしてロックを解除しましょう。",
  "socket-opening": "レバーとロードプレートを開いています…",
  "cpu-placement": "CPUをつかんで、ソケットの上までドラッグしてください。向きを合わせて配置します。",
  "cpu-placed-open": "CPUを配置できました。もう一度ソケットレバーをタップして固定します。",
  "socket-closing": "ロードプレートを閉じ、CPUを固定しています…",
  "cpu-installed": "CPUの取り付けが完了しました！次はCPUクーラーの工程へ進みます。",
};

export default function PcBuilder() {
  const [motherboardId, setMotherboardId] = useState<MotherboardId | null>(null);
  const [cpuId, setCpuId] = useState<CpuId | null>(null);
  const [phase, setPhase] = useState<SetupPhase>("select-motherboard");

  const motherboard = MOTHERBOARDS.find(item => item.id === motherboardId);
  const cpu = CPUS.find(item => item.id === cpuId);
  const chooseMotherboard = (id: MotherboardId) => {
    setMotherboardId(id); setCpuId(null); setPhase("select-cpu");
  };
  const chooseCpu = (id: CpuId) => { setCpuId(id); setPhase("cpu-selected"); };
  const onLever = () => {
    if (phase === "cpu-selected") setPhase("socket-opening");
    else if (phase === "cpu-placed-open") setPhase("socket-closing");
  };
  const onAnimationComplete = (next: "cpu-placement" | "cpu-installed") => setPhase(next);

  return (
    <GameFrame title="自作PCを組み立てよう" kicker="PC BUILDER · ASSEMBLY" description="実在するPCパーツを選び、ひとつずつ取り付けていく3D組み立て体験。">
      <main className="pc-builder-page">
        <header className="pc-builder-intro">
          <div><span className="pc-builder-step">STEP {phase === "select-motherboard" ? "01" : phase === "select-cpu" ? "02" : "03"}</span><h2>{phase === "select-motherboard" ? "マザーボードを選ぶ" : phase === "select-cpu" ? "CPUを選ぶ" : "CPUを取り付ける"}</h2></div>
          <p>{HELP[phase]}</p>
        </header>

        {phase === "select-motherboard" && (
          <section className="pc-product-grid" aria-label="マザーボード一覧">
            {MOTHERBOARDS.map(item => <button className="pc-product-card" key={item.id} onClick={() => chooseMotherboard(item.id)}>
              <span className="pc-product-maker">{item.maker} · {item.chipset}</span><strong>{item.name}</strong><span>{item.description}</span>
              <small>{item.socket} / {item.formFactor} / {item.memory}</small><b>このマザーボードを選択 <span>→</span></b>
            </button>)}
          </section>
        )}

        {phase === "select-cpu" && motherboard && (
          <section className="pc-selection-panel">
            <div className="pc-selected-hardware"><span>選択中のマザーボード</span><strong>{motherboard.maker} {motherboard.name}</strong><small>{motherboard.socket} · {motherboard.chipset} · {motherboard.memory}</small><button onClick={() => setPhase("select-motherboard")}>変更する</button></div>
            <div className="pc-product-grid">
              {CPUS.filter(item => item.socket === motherboard.socket).map(item => <button className="pc-product-card" key={item.id} onClick={() => chooseCpu(item.id)}>
                <span className="pc-product-maker">INTEL · {item.family}</span><strong>{item.name}</strong><span>{item.detail}</span><small>{item.cores}コア / {item.threads}スレッド / 最大{item.maxTurboGHz} GHz</small><b>このCPUを選択 <span>→</span></b>
              </button>)}
            </div>
          </section>
        )}

        {motherboard && cpu && phase !== "select-motherboard" && phase !== "select-cpu" && (
          <section className="pc-assembly-layout">
            <div className="pc-workbench-panel">
              <div className="pc-workbench-heading"><span>3D WORKBENCH</span><strong>{motherboard.maker} {motherboard.name}</strong><small>{cpu.name}</small></div>
              <PcWorkbench motherboardId={motherboard.id} cpuId={cpu.id} phase={phase} onLever={onLever} onCpuPlaced={() => setPhase("cpu-placed-open")} onAnimationComplete={onAnimationComplete}/>
              <div className="pc-workbench-hint">ドラッグ：CPUを移動 / 空白部分をドラッグ：視点を回転 / ホイール：拡大・縮小</div>
            </div>
            <aside className="pc-instruction-card">
              <span className="pc-builder-step">ASSEMBLY GUIDE</span><h3>{phase === "cpu-installed" ? "CPU装着完了" : "CPUソケットの取り付け"}</h3><p>{HELP[phase]}</p>
              <div className="pc-progress"><i className={phase === "cpu-installed" ? "done" : "active"}/><i className={phase === "cpu-installed" ? "done" : ""}/><i className={phase === "cpu-installed" ? "done" : ""}/></div>
              {phase === "cpu-installed" && <button className="pc-next-button" onClick={() => setPhase("select-motherboard")}>もう一度組み立てる</button>}
              <small>※ 3Dモデルは製品の外観・構造を参考にした学習用の概略再現です。実際の製品寸法や内部構造を完全に再現するものではありません。</small>
            </aside>
          </section>
        )}
      </main>
    </GameFrame>
  );
}
