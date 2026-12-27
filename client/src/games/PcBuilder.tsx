import { useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as THREE from "three";
import GameFrame from "./GameFrame";

const OPTIONS = {
  cpu: [
    { name: "Kaze Core 5", price: 24800, watts: 65, color: "#d8b56c", detail: "バランス重視 · 6コア" },
    { name: "Kaze Core 7", price: 42800, watts: 105, color: "#9cc8bd", detail: "ゲームも制作も · 8コア" },
    { name: "Kaze Core 9", price: 66800, watts: 125, color: "#bd91b1", detail: "高性能 · 12コア" },
  ],
  motherboard: [
    { name: "風見 ATX", price: 19800, color: "#37715d", detail: "標準サイズ · 拡張性重視" },
    { name: "風見 Mini-ITX", price: 23800, color: "#547494", detail: "コンパクト · 省スペース" },
  ],
  memory: [
    { name: "風見メモリ 16 GB", price: 6800, watts: 5, sticks: 2, color: "#86b8a4", detail: "8 GB × 2" },
    { name: "風見メモリ 32 GB", price: 12800, watts: 7, sticks: 2, color: "#d2ab6c", detail: "16 GB × 2" },
    { name: "風見メモリ 64 GB", price: 24800, watts: 10, sticks: 4, color: "#a58cc4", detail: "16 GB × 4" },
  ],
  gpu: [
    { name: "KGP Graphics 60", price: 39800, watts: 160, length: 0.72, color: "#6e9d88", detail: "フルHD向け" },
    { name: "KGP Graphics 70", price: 74800, watts: 230, length: 0.96, color: "#7b91c1", detail: "WQHD向け" },
    { name: "KGP Graphics 80", price: 128000, watts: 320, length: 1.12, color: "#bd826f", detail: "4K・高負荷向け" },
  ],
  storage: [
    { name: "風見 NVMe 1 TB", price: 9800, color: "#a3b6ab", detail: "高速SSD · 1 TB" },
    { name: "風見 NVMe 2 TB", price: 16800, color: "#c7a36e", detail: "高速SSD · 2 TB" },
  ],
  cooling: [
    { name: "空冷タワー", price: 7800, watts: 4, color: "#c59e68", detail: "静音・メンテナンス簡単" },
    { name: "水冷ラジエーター", price: 16800, watts: 8, color: "#76a8c3", detail: "冷却性能・ドレスアップ" },
  ],
  case: [
    { name: "木目のミドルタワー", price: 12800, color: "#9d7654", detail: "標準サイズ · 木目パネル" },
    { name: "コンパクトケース", price: 14800, color: "#76928b", detail: "小さく置ける · Mini-ITX" },
  ],
  power: [
    { name: "風見電源 650 W", price: 9800, watts: 650, color: "#bb9865", detail: "650 W · 80 PLUS Gold" },
    { name: "風見電源 850 W", price: 14800, watts: 850, color: "#8795b5", detail: "850 W · 80 PLUS Gold" },
  ],
} as const;

type Category = keyof typeof OPTIONS;
type Selection = Record<Category, number>;
type PartOption = { name: string; price: number; detail: string; color: string; watts?: number };
const CATEGORY_LABELS: Record<Category, string> = {
  cpu: "CPU",
  motherboard: "マザーボード",
  memory: "メモリ",
  gpu: "グラフィックボード",
  storage: "ストレージ",
  cooling: "CPUクーラー",
  case: "PCケース",
  power: "電源ユニット",
};
const CATEGORIES = Object.keys(OPTIONS) as Category[];
const INITIAL_SELECTION: Selection = {
  cpu: 0,
  motherboard: 0,
  memory: 1,
  gpu: 1,
  storage: 0,
  cooling: 0,
  case: 0,
  power: 0,
};

function getOption(category: Category, index: number): PartOption {
  const option = OPTIONS[category][index];
  if (!option) throw new Error(`${CATEGORY_LABELS[category]}の選択が正しくありません。`);
  return option;
}

function createBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  color: string,
  options: { roughness?: number; metalness?: number; opacity?: number } = {},
) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.48,
    metalness: options.metalness ?? 0.35,
    transparent: (options.opacity ?? 1) < 1,
    opacity: options.opacity ?? 1,
    depthWrite: (options.opacity ?? 1) >= 1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createFan(group: THREE.Group, x: number, y: number, z: number, color: string) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.035, 8, 32),
    new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.35 }),
  );
  ring.position.set(x, y, z);
  group.add(ring);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.055, 20),
    new THREE.MeshStandardMaterial({ color: "#d9c18b", metalness: 0.4 }),
  );
  hub.rotation.x = Math.PI / 2;
  hub.position.set(x, y, z);
  group.add(hub);
  for (let blade = 0; blade < 5; blade++) {
    const angle = blade * Math.PI * 2 / 5;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.13, 0.018),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
    );
    fin.position.set(x + Math.cos(angle) * 0.12, y + Math.sin(angle) * 0.12, z + 0.018);
    fin.rotation.z = angle;
    group.add(fin);
  }
}

function makeComputer(selection: Selection) {
  const assembly = new THREE.Group();
  const frame = new THREE.Group();
  assembly.add(frame);

  const caseOption = getOption("case", selection.case);
  const boardOption = getOption("motherboard", selection.motherboard);
  const cpuOption = getOption("cpu", selection.cpu);
  const memoryOption = OPTIONS.memory[selection.memory];
  const gpuOption = OPTIONS.gpu[selection.gpu];
  const storageOption = getOption("storage", selection.storage);
  const coolingOption = getOption("cooling", selection.cooling);
  const compact = selection.case === 1;
  const scale = compact ? 0.82 : 1;
  frame.scale.setScalar(scale);

  const frameColor = caseOption.color;
  const frameParts: Array<[number, number, number, number, number, number]> = [
    [-0.94, 1.6, 0, 0.1, 3.2, 0.1], [0.94, 1.6, 0, 0.1, 3.2, 0.1],
    [0, 3.15, 0, 1.96, 0.1, 0.1], [0, 0.05, 0, 1.96, 0.1, 0.1],
    [-0.94, 1.6, -0.68, 0.1, 3.2, 0.1], [0.94, 1.6, -0.68, 0.1, 3.2, 0.1],
    [0, 3.15, -0.68, 1.96, 0.1, 0.1], [0, 0.05, -0.68, 1.96, 0.1, 0.1],
    [0, 0.05, -0.34, 1.88, 0.08, 0.62],
  ];
  frameParts.forEach(([x, y, z, w, h, d]) => createBox(frame, [w, h, d], [x, y, z], frameColor, { metalness: 0.5 }));
  createBox(frame, [1.82, 3, 0.025], [0, 1.6, 0.71], "#b4d7ce", { opacity: 0.09, metalness: 0.1 });
  createBox(frame, [0.025, 3, 0.62], [-0.985, 1.6, -0.34], frameColor);
  createBox(frame, [0.025, 3, 0.62], [0.985, 1.6, -0.34], frameColor);

  const board = new THREE.Group();
  board.position.set(-0.02, 1.69, 0.42);
  frame.add(board);
  createBox(board, [1.54, 2.48, 0.075], [0, 0, -0.08], boardOption.color, { metalness: 0.14 });
  createBox(board, [0.54, 0.54, 0.13], [-0.25, 0.45, 0.02], cpuOption.color, { metalness: 0.68, roughness: 0.25 });
  createBox(board, [0.48, 0.48, 0.045], [-0.25, 0.45, 0.11], "#394b4a", { metalness: 0.55 });

  const ramCount = memoryOption.sticks;
  for (let index = 0; index < ramCount; index++) {
    const x = -0.69 + index * (ramCount === 4 ? 0.22 : 0.42);
    createBox(board, [0.095, 0.8, 0.09], [x, 0.58, 0.08], memoryOption.color, { metalness: 0.48 });
    createBox(board, [0.025, 0.48, 0.015], [x, 0.58, 0.13], "#d8c18d", { metalness: 0.65 });
  }

  const graphicsLength = gpuOption.length;
  createBox(frame, [graphicsLength, 0.26, 0.46], [0.12, 0.83, 0.43], gpuOption.color, { metalness: 0.42 });
  createBox(frame, [graphicsLength * 0.57, 0.04, 0.025], [0.12, 0.83, 0.67], "#d8c28d", { metalness: 0.6 });
  createFan(frame, 0.12 - graphicsLength * 0.24, 0.83, 0.685, "#344b47");
  createFan(frame, 0.12 + graphicsLength * 0.24, 0.83, 0.685, "#344b47");
  createBox(frame, [0.42, 0.07, 0.14], [0.69, 0.42, 0.36], storageOption.color, { metalness: 0.55 });

  createBox(frame, [0.48, 0.48, 0.52], [0.2, 0.36, -0.1], "#313b3a", { metalness: 0.7 });
  createBox(frame, [0.3, 0.1, 0.54], [0.2, 0.1, -0.1], "#161e1e", { metalness: 0.55 });

  if (selection.cooling === 0) {
    createBox(frame, [0.34, 0.63, 0.28], [-0.24, 2.24, 0.38], coolingOption.color, { metalness: 0.48 });
    createBox(frame, [0.39, 0.06, 0.31], [-0.24, 1.91, 0.39], "#475552", { metalness: 0.62 });
    createFan(frame, -0.24, 2.24, 0.54, "#405953");
  } else {
    createBox(frame, [0.16, 1.05, 0.3], [0.72, 2.13, 0.38], coolingOption.color, { metalness: 0.6 });
    for (let y = 1.72; y <= 2.55; y += 0.4) createFan(frame, 0.72, y, 0.55, "#435c67");
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.96, 0.5),
      new THREE.Vector3(-0.6, 2.15, 0.57),
      new THREE.Vector3(-0.56, 2.65, 0.57),
      new THREE.Vector3(0.7, 2.65, 0.53),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(tubeCurve, 32, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: "#74b7c5", metalness: 0.4 }),
    );
    frame.add(tube);
    createBox(frame, [0.34, 0.09, 0.34], [-0.24, 1.97, 0.4], coolingOption.color, { metalness: 0.45 });
  }

  for (let index = 0; index < 3; index++) createFan(frame, -0.62, 0.72 + index * 0.8, 0.6, frameColor);
  const stage = new THREE.Group();
  stage.add(assembly);
  assembly.rotation.y = -0.12;
  return stage;
}

function optionTotal(selection: Selection, field: "price" | "watts"): number {
  return CATEGORIES.reduce((sum, category) => sum + (getOption(category, selection[category])[field] ?? 0), 0);
}

function estimatedSystemWatts(selection: Selection): number {
  return CATEGORIES.filter(category => category !== "power")
    .reduce((sum, category) => sum + (getOption(category, selection[category]).watts ?? 0), 0);
}

export default function PcBuilder() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState(INITIAL_SELECTION);
  const [sceneError, setSceneError] = useState("");
  const totalPrice = useMemo(() => optionTotal(selection, "price"), [selection]);
  const estimatedWatts = useMemo(() => estimatedSystemWatts(selection), [selection]);
  const selectedPower = OPTIONS.power[selection.power];
  const powerIsEnough = selectedPower.watts >= estimatedWatts * 1.3;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setSceneError("この環境では3D表示を利用できません。別のブラウザーでお試しください。");
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#edf1eb");
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(4.6, 3.3, 6.3);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-label", "ドラッグで回転できる3D自作PCモデル");
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    stage.replaceChildren(renderer.domElement);
    setSceneError("");

    scene.add(new THREE.HemisphereLight("#ffffff", "#66756e", 2.2));
    const keyLight = new THREE.DirectionalLight("#fff1d6", 3.1);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#c1d7ea", 1.4);
    fillLight.position.set(-5, 3, 2);
    scene.add(fillLight);
    const grid = new THREE.GridHelper(8, 24, "#a9b9ad", "#d2dad2");
    grid.position.y = -0.03;
    scene.add(grid);

    const computer = makeComputer(selection);
    computer.position.y = 0.03;
    scene.add(computer);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.55, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.8;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI * 0.82;

    const resize = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    let animationFrame = 0;
    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      controls.dispose();
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [selection]);

  const setPart = (category: Category, index: number) => {
    setSelection(old => {
      const next = { ...old, [category]: index };
      if (category === "case" && index === 1 && next.motherboard === 0) next.motherboard = 1;
      if (category === "motherboard" && index === 0 && next.case === 1) next.case = 0;
      return next;
    });
  };

  return (
    <GameFrame title="自作PCづくりを体験しよう！" kicker="BUILD · YOUR PC" description="パーツを選んで、あなただけのPCを組み立てよう。モデルはドラッグで回転、スクロールで拡大・縮小できます。">
      <div className="pc-builder">
        <section className="pc-builder-visual" aria-label="組み立て中のPC">
          <div className="pc-builder-stage" ref={stageRef}/>
          <div className="pc-builder-summary">
            <span>合計 <strong>{totalPrice.toLocaleString("ja-JP")}円</strong></span>
            <span>推定消費電力 <strong>{estimatedWatts} W</strong></span>
            <span className={powerIsEnough ? "pc-power-ok" : "pc-power-warning"}>
              {powerIsEnough ? "電源容量の目安 OK" : "電源容量に余裕がありません"}
            </span>
          </div>
          {sceneError && <p className="arcade-error" role="alert">{sceneError}</p>}
        </section>
        <section className="pc-builder-parts" aria-label="PCパーツ選択">
          <div className="pc-builder-heading">
            <div><p className="arcade-kicker">YOUR CONFIGURATION</p><h2>パーツを選ぶ</h2></div>
            <span>{CATEGORIES.length} パーツ</span>
          </div>
          <div className="pc-part-list">
            {CATEGORIES.map(category => (
              <fieldset className="pc-part-category" key={category}>
                <legend>{CATEGORY_LABELS[category]} <span>{OPTIONS[category].length}種類</span></legend>
                <div className="pc-part-options">
                  {OPTIONS[category].map((option, index) => (
                    <button
                      type="button"
                      key={option.name}
                      aria-pressed={selection[category] === index}
                      className={selection[category] === index ? "pc-part-option selected" : "pc-part-option"}
                      onClick={() => setPart(category, index)}
                    >
                      <span className="pc-part-option-top"><i style={{ backgroundColor: option.color }}/><strong>{option.name}</strong></span>
                      <span className="pc-part-option-bottom"><small>{option.detail}</small><b>{option.price.toLocaleString("ja-JP")}円</b></span>
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>
      </div>
    </GameFrame>
  );
}
