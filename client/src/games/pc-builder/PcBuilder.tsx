import { useRef, useState } from "react";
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
 const [shareOpen,setShareOpen]=useState(false),[nickname,setNickname]=useState("");
 const [shareBusy,setShareBusy]=useState(false);
 const nicknameRef=useRef<HTMLInputElement>(null);
 const buildParts = motherboard&&cpu ? [
  ["マザーボード",motherboard.name],["CPU",cpu.name+" · "+cpu.cores+"コア / "+cpu.threads+"スレッド"],
  ["メモリ","DDR5 32GB（16GB × 2）"],["ストレージ","M.2 NVMe SSD 1TB"],
  ["CPUクーラー","デュアルタワー空冷"],["GPU","GeForce RTX 5070 Ti 16GB"],
  ["電源","850W 80 PLUS Gold"]
 ] as const : [];
 const shareBuild = async () => {
  if(!nickname.trim() || !motherboard || !cpu) return;
  setShareBusy(true);
  try {
   const canvas=document.createElement("canvas"); canvas.width=1200; canvas.height=675;
   const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("画像を生成できませんでした");
   const gradient=ctx.createLinearGradient(0,0,1200,675); gradient.addColorStop(0,"#f5f8f6"); gradient.addColorStop(1,"#dfeae5");
   ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,675);
   ctx.fillStyle="#173d31";ctx.font="700 26px sans-serif";ctx.fillText("KGP PC BUILDER  /  MY BUILD",72,72);
   ctx.fillStyle="#17231e";ctx.font="700 52px sans-serif";ctx.fillText(nickname.trim()+" が組み立てたPC",72,145);
   ctx.fillStyle="#607269";ctx.font="24px sans-serif";ctx.fillText("自分でパーツを選んで組み立てました。",72,190);
   ctx.fillStyle="#ffffff";ctx.beginPath();ctx.roundRect(60,230,1080,350,24);ctx.fill();
   buildParts.forEach((part,index)=>{const col=index<4?0:1;const row=index<4?index:index-4;const x=100+col*520;const y=292+row*68;ctx.fillStyle="#718078";ctx.font="20px sans-serif";ctx.fillText(part[0],x,y);ctx.fillStyle="#17231e";ctx.font="600 23px sans-serif";ctx.fillText(part[1].length>34?part[1].slice(0,32)+"…":part[1],x,y+31);});
   ctx.fillStyle="#173d31";ctx.font="600 20px sans-serif";ctx.fillText("game.official-kgp.com/pc-builder",72,630);
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("画像の書き出しに失敗しました")),"image/png"));
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="my-pc-build.png";a.click();URL.revokeObjectURL(url);
   const postText=nickname.trim()+" が組み立てたPC！\n自分でパーツを選んでPCを組み立ててみよう！\nhttps://game.official-kgp.com/pc-builder";
   window.open("https://twitter.com/intent/tweet?text="+encodeURIComponent(postText),"_blank","noopener,noreferrer");
   setShareOpen(false);
  } catch(error){window.alert(error instanceof Error?error.message:"画像の作成に失敗しました");}
  finally{setShareBusy(false);}
 };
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
 {phase==="complete"&&<div className="pc-spec-summary"><strong>完成したPCの構成</strong><dl>{buildParts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="pc-share-area"><p>完成記念カードを画像にして、Xでシェアできます。</p><button className="pc-next-button" onClick={()=>{setShareOpen(true);setTimeout(()=>nicknameRef.current?.focus(),0);}}>完成したPCをXでシェア</button>{shareOpen&&<div className="pc-share-form"><label htmlFor="pc-builder-nickname">画像に表示するニックネーム（表示名）</label><input ref={nicknameRef} id="pc-builder-nickname" value={nickname} maxLength={24} placeholder="例：Suiten" onChange={e=>setNickname(e.target.value)}/><small>ニックネームは投稿画像にのみ表示します。画像を保存した後、Xの投稿画面が開きます。保存した画像を投稿に添付してください。</small><button className="pc-next-button" disabled={!nickname.trim()||shareBusy} onClick={shareBuild}>{shareBusy?"画像を作成中…":"画像を作成してXを開く"}</button><button className="pc-share-cancel" onClick={()=>setShareOpen(false)}>キャンセル</button></div>}<button className="pc-next-button pc-restart-button" onClick={reset}>もう一度組み立てる</button></div></div>}
 <small>※ パーツ構成は組み立て体験用のサンプルです。3Dモデルは製品構造を参考にした概略表現です。</small></aside></section>}
 </main></GameFrame>;
}
