import { useState } from "react";
import GameFrame from "../GameFrame";
import PcWorkbench, { type AssemblyPhase } from "./PcWorkbench";
import { CPUS, MOTHERBOARDS, type CpuId, type MotherboardId } from "./hardwareCatalog";
import "./pc-builder.css";

type Phase = "select-motherboard" | "select-cpu" | AssemblyPhase;
const steps: {id:AssemblyPhase;title:string;description:string;action:string}[] = [
{id:"board-selected",title:"マザーボードを確認",description:"CPUソケット、メモリスロット、M.2、電源端子などの位置を確認します。",action:"CPUの取り付けへ"},
{id:"cpu-selected",title:"CPUを取り付ける",description:"ソケットレバーを操作してロードプレートを開き、CPUを配置します。",action:""},
{id:"socket-opening",title:"ソケットを開く",description:"レバーとロードプレートを開いています。",action:""},
{id:"cpu-placement",title:"CPUを配置",description:"CPUをつかんでソケットの上までドラッグしてください。",action:""},
{id:"cpu-placed-open",title:"CPUを固定",description:"CPUを配置できました。レバーを戻して固定します。",action:""},
{id:"socket-closing",title:"CPUを固定中",description:"ロードプレートを閉じ、CPUを固定しています。",action:""},
{id:"cpu-installed",title:"メモリを取り付ける",description:"DDR5メモリを推奨スロットA2・B2に取り付けます。",action:"メモリを取り付ける"},
{id:"memory-installed",title:"M.2 SSDを取り付ける",description:"M.2スロットにNVMe SSDを配置して固定します。",action:"SSDを取り付ける"},
{id:"ssd-installed",title:"ケースを準備",description:"PCケースを作業台に置き、マザーボードの取り付け準備をします。",action:"ケースを準備する"},
{id:"case-ready",title:"マザーボードを取り付ける",description:"スペーサー位置を確認し、マザーボードを配置してネジで固定します。",action:"マザーボードを固定する"},
{id:"board-mounted",title:"CPUクーラーを取り付ける",description:"CPUクーラーをCPU上に配置して固定します。",action:"CPUクーラーを取り付ける"},
{id:"cooler-installed",title:"ケースファンを取り付ける",description:"吸気・排気方向を意識してケースファンを取り付けます。",action:"ファンを取り付ける"},
{id:"fans-installed",title:"電源ユニットを取り付ける",description:"電源ユニットをケース内に配置して固定します。",action:"電源を取り付ける"},
{id:"psu-installed",title:"電源ケーブルを接続",description:"24ピンATX、CPU補助電源、ファンなど給電が必要な端子を接続します。",action:"電源ケーブルを接続する"},
{id:"power-connected",title:"グラフィックボードを取り付ける",description:"ケースを横倒しにしてPCIeスロットへGPUを装着します。",action:"GPUを取り付ける"},
{id:"gpu-installed",title:"配線を仕上げる",description:"GPU補助電源など、残っている電源ケーブルを接続します。",action:"残りのケーブルを接続する"},
{id:"all-cables-connected",title:"ケーブルを整理",description:"ケーブルをまとめ、ケース内部の配線を整えます。",action:"ケーブルをまとめる"},
{id:"complete",title:"組み立て完了",description:"PCの組み立てが完了しました。構成パーツとスペックを確認しましょう。",action:""}
];
const next:Partial<Record<AssemblyPhase,AssemblyPhase>>={"board-selected":"cpu-selected","cpu-installed":"memory-installed","memory-installed":"ssd-installed","ssd-installed":"case-ready","case-ready":"board-mounted","board-mounted":"cooler-installed","cooler-installed":"fans-installed","fans-installed":"psu-installed","psu-installed":"power-connected","power-connected":"gpu-installed","gpu-installed":"all-cables-connected","all-cables-connected":"complete"};

export default function PcBuilder(){
 const [mb,setMb]=useState<MotherboardId|null>(null),[cpuId,setCpuId]=useState<CpuId|null>(null),[phase,setPhase]=useState<Phase>("select-motherboard");
 const motherboard=MOTHERBOARDS.find(x=>x.id===mb),cpu=CPUS.find(x=>x.id===cpuId);
 const step=phase!=="select-motherboard"&&phase!=="select-cpu"?steps.find(x=>x.id===phase):undefined;
 const advance=()=>{if(phase==="board-selected")setPhase("cpu-selected");else if(next[phase as AssemblyPhase])setPhase(next[phase as AssemblyPhase]!);};
 const reset=()=>{setMb(null);setCpuId(null);setPhase("select-motherboard");};
 return <GameFrame title="自作PCを組み立てよう" kicker="PC BUILDER · ASSEMBLY" description="パーツを選び、順番に取り付けてPCを完成させよう。"><main className="pc-builder-page">
 <header className="pc-builder-intro"><div><span className="pc-builder-step">PC ASSEMBLY</span><h2>{phase==="select-motherboard"?"マザーボードを選ぶ":phase==="select-cpu"?"CPUを選ぶ":step?.title}</h2></div><p>{phase==="select-motherboard"?"最初にマザーボードを選びましょう。":phase==="select-cpu"?"選択したマザーボードに対応するCPUを選びます。":step?.description}</p></header>
 {phase==="select-motherboard"&&<section className="pc-product-grid">{MOTHERBOARDS.map(x=><button className="pc-product-card" key={x.id} onClick={()=>{setMb(x.id);setPhase("select-cpu");}}><span className="pc-product-maker">{x.maker} · {x.chipset}</span><strong>{x.name}</strong><span>{x.description}</span><small>{x.socket} / {x.formFactor} / {x.memory}</small><b>このマザーボードを選択 →</b></button>)}</section>}
 {phase==="select-cpu"&&motherboard&&<section className="pc-selection-panel"><div className="pc-selected-hardware"><span>選択中のマザーボード</span><strong>{motherboard.name}</strong><small>{motherboard.socket} · {motherboard.memory}</small><button onClick={()=>setPhase("select-motherboard")}>変更する</button></div><div className="pc-product-grid">{CPUS.filter(x=>x.socket===motherboard.socket).map(x=><button className="pc-product-card" key={x.id} onClick={()=>{setCpuId(x.id);setPhase("board-selected");}}><span className="pc-product-maker">INTEL · {x.family}</span><strong>{x.name}</strong><span>{x.detail}</span><small>{x.cores}コア / {x.threads}スレッド / 最大{x.maxTurboGHz} GHz</small><b>このCPUを選択 →</b></button>)}</div></section>}
 {motherboard&&cpu&&step&&<section className="pc-assembly-layout"><div className="pc-workbench-panel"><div className="pc-workbench-heading"><span>ASSEMBLY WORKBENCH</span><strong>{motherboard.name}</strong><small>{cpu.name}</small></div><PcWorkbench motherboardId={motherboard.id} cpuId={cpu.id} phase={phase as AssemblyPhase} onLever={()=>{if(phase==="cpu-selected")setPhase("socket-opening");else if(phase==="cpu-placed-open")setPhase("socket-closing");}} onCpuPlaced={()=>setPhase("cpu-placed-open")} onAnimationComplete={setPhase}/><div className="pc-workbench-hint">ドラッグ：CPUを移動 / 空白部分をドラッグ：視点を回転 / ホイール：拡大・縮小</div></div>
 <aside className="pc-instruction-card"><span className="pc-builder-step">ASSEMBLY GUIDE · {steps.findIndex(x=>x.id===phase)+1} / {steps.length}</span><h3>{step.title}</h3><p>{step.description}</p><div className="pc-progress"><i className="done"/><i className={steps.findIndex(x=>x.id===phase)>=6?"done":"active"}/><i className={steps.findIndex(x=>x.id===phase)>=12?"done":""}/><i className={phase==="complete"?"done":""}/></div>
 {step.action&&phase!=="cpu-selected"&&phase!=="cpu-placed-open"&&phase!=="socket-opening"&&phase!=="cpu-placement"&&phase!=="socket-closing"&&<button className="pc-next-button" onClick={advance}>{step.action} →</button>}
 {phase==="cpu-selected"&&<p className="pc-action-note">3D画面のソケットレバーを操作してください。</p>}{phase==="cpu-placed-open"&&<p className="pc-action-note">3D画面のレバーを戻してCPUを固定してください。</p>}
 {phase==="complete"&&<div className="pc-spec-summary"><strong>完成したPCの構成（サンプル）</strong><dl><div><dt>マザーボード</dt><dd>{motherboard.name}</dd></div><div><dt>CPU</dt><dd>{cpu.name} · {cpu.cores}コア / {cpu.threads}スレッド</dd></div><div><dt>メモリ</dt><dd>DDR5 32GB（16GB × 2）</dd></div><div><dt>ストレージ</dt><dd>M.2 NVMe SSD 1TB</dd></div><div><dt>CPUクーラー</dt><dd>デュアルタワー空冷</dd></div><div><dt>GPU</dt><dd>GeForce RTX 5070 Ti 16GB</dd></div><div><dt>電源</dt><dd>850W 80 PLUS Gold</dd></div></dl><button className="pc-next-button" onClick={reset}>もう一度組み立てる</button></div>}
 <small>※ パーツ構成は組み立て体験用のサンプルです。3Dモデルは製品構造を参考にした概略表現です。</small></aside></section>}
 </main></GameFrame>;
}
