import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createCpu } from "./CpuModel";
import { createMotherboard } from "./MotherboardModel";
import { createCpuSocket } from "./CpuSocket";
import { createPointerRaycaster } from "./PcInteraction";
import { getCpu, getMotherboard, type CpuId, type MotherboardId } from "./hardwareCatalog";

export type AssemblyPhase =
  | "idle" | "complete" | "cable-management" | "cpu-open" | "cpu-place" | "cpu-close"
  | "memory-install"
  | "ssd-open" | "ssd-film" | "ssd-install" | "ssd-close"
  | "board-install" | "board-screw"
  | "cooler-install" | "fan-install"
  | "psu-install" | "psu-cables"
  | "case-turn" | "gpu-install" | "component-cables";

interface WorkbenchVisuals {
  memoryColor: string;
  ssdColor: string;
  caseColor: string;
  coolerColor: string;
  fanColor: string;
  psuColor: string;
  gpuColor: string;
}

interface Props {
  motherboardId: MotherboardId;
  cpuId: CpuId;
  phase: AssemblyPhase;
  coolerType: "air" | "liquid";
  visuals: WorkbenchVisuals;
  onPhaseChange: (phase: string) => void;
}

type HitKind =
  | "socket-lever" | "cpu" | "board-grip" | "case-turn"
  | "ram-lock-0" | "ram-lock-1" | "ram-0" | "ram-1"
  | "ssd-screw-0" | "ssd-screw-1" | "ssd-screw-2" | "ssd-screw-3"
  | "ssd-cover-0" | "ssd-cover-1" | "ssd-film-0" | "ssd-film-1" | "ssd-0" | "ssd-1"
  | "board-screw-0" | "board-screw-1" | "board-screw-2" | "board-screw-3"
  | "cooler" | "radiator" | "cooler-screw-0" | "cooler-screw-1" | "cooler-screw-2" | "cooler-screw-3"
  | "fan-0" | "fan-1"
  | "psu" | "psu-screw-0" | "psu-screw-1" | "psu-screw-2" | "psu-screw-3"
  | "psu-cable-0" | "psu-cable-1" | "psu-cable-2"
  | "gpu" | "gpu-screw"
  | "component-cable-0" | "component-cable-1" | "component-cable-2" | "component-cable-3" | "component-cable-4";

interface HitTarget {
  mesh: THREE.Mesh;
  kind: HitKind;
  object?: THREE.Group;
  target?: THREE.Vector3;
}

function makeBox(parent: THREE.Group, size: [number, number, number], position: [number, number, number], color: string, options: { metalness?: number; roughness?: number; opacity?: number } = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    metalness: options.metalness ?? 0.35,
    roughness: options.roughness ?? 0.48,
    transparent: (options.opacity ?? 1) < 1,
    opacity: options.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function partGroup(parent: THREE.Group, kind: HitKind, size: [number, number, number], color: string, start: [number, number, number], hitTargets: HitTarget[]) {
  const group = new THREE.Group();
  group.position.set(...start);
  parent.add(group);
  const body = makeBox(group, size, [0, 0, 0], color, { metalness: 0.5 });
  body.userData.kind = kind;
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(size[0] * 1.15, size[1] * 1.8 + 0.06, size[2] * 1.15),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hit.position.y = 0.02;
  hit.userData.kind = kind;
  hitTargets.push({ mesh: hit, kind, object: group });
  group.add(hit);
  return group;
}

function clickTarget(parent: THREE.Group, kind: HitKind, position: [number, number, number], size: [number, number, number], hitTargets: HitTarget[]) {
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hit.position.set(...position);
  hit.userData.kind = kind;
  hitTargets.push({ mesh: hit, kind });
  parent.add(hit);
  return hit;
}

export default function PcWorkbench({ motherboardId, cpuId, phase, coolerType, visuals, onPhaseChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ motherboardId, cpuId, phase, coolerType, visuals, onPhaseChange });
  propsRef.current = { motherboardId, cpuId, phase, coolerType, visuals, onPhaseChange };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    } catch {
      host.dataset.error = "WebGLを利用できません";
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9eeeb");
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(5.1, 5.7, 7.1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-label", "3D PC組み立て作業台。パーツのドラッグや固定具のクリックで組み立てます。");
    host.replaceChildren(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#ffffff", "#65716c", 2.1));
    const key = new THREE.DirectionalLight("#fff5df", 3.2);
    key.position.set(3.5, 7, 4);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight("#d4e6f0", 1.2);
    fill.position.set(-4, 4, -2);
    scene.add(fill);

    const table = new THREE.Mesh(new THREE.BoxGeometry(8, 0.22, 6), new THREE.MeshStandardMaterial({ color: "#d7ded9", roughness: 0.86 }));
    table.position.y = -0.2;
    table.receiveShadow = true;
    scene.add(table);

    const hitTargets: HitTarget[] = [];
    const visibleScrews: Record<"ssd" | "board" | "cooler" | "psu" | "gpu", THREE.Mesh[]> = {
      ssd: [], board: [], cooler: [], psu: [], gpu: [],
    };
    const motherboard = getMotherboard(propsRef.current.motherboardId);
    const board = createMotherboard(motherboard);
    board.position.set(-1.28, 0, 0);
    scene.add(board);

    const socket = createCpuSocket();
    socket.group.position.set(-0.1, 0.16, 0.38);
    board.add(socket.group);
    hitTargets.push({ mesh: socket.hitTarget, kind: "socket-lever" });

    const cpu = createCpu(getCpu(propsRef.current.cpuId));
    cpu.position.set(-1.9, 0.54, 0.4);
    cpu.rotation.y = -0.18;
    board.add(cpu);
    clickTarget(cpu, "cpu", [0, 0, 0], [0.85, 0.2, 0.85], hitTargets);
    hitTargets[hitTargets.length - 1].object = cpu;

    // The four DIMM latches must be opened at the recommended A2/B2 slots before insertion.
    const ramLocks: THREE.Group[] = [];
    const ramLockPositions: [number, number, number][] = [[1.34, 0.2, -0.54], [1.66, 0.2, -0.54]];
    ramLockPositions.forEach((position, index) => {
      const lock = new THREE.Group();
      lock.position.set(...position);
      const body = makeBox(lock, [0.11, 0.12, 0.13], [0, 0, 0], "#d3d9d8", { metalness: 0.7 });
      body.userData.kind = "ram-lock";
      board.add(lock);
      ramLocks.push(lock);
      clickTarget(lock, (index === 0 ? "ram-lock-0" : "ram-lock-1"), [0, 0, 0], [0.2, 0.2, 0.2], hitTargets);
    });
    const ramTargets = [new THREE.Vector3(1.34, 0.25, -0.08), new THREE.Vector3(1.66, 0.25, -0.08)];
    const rams = [
      partGroup(board, "ram-0", [0.095, 0.72, 0.12], propsRef.current.visuals.memoryColor, [2.35, 0.48, 0.72], hitTargets),
      partGroup(board, "ram-1", [0.095, 0.72, 0.12], propsRef.current.visuals.memoryColor, [2.65, 0.48, 1.15], hitTargets),
    ];
    rams.forEach((ram) => makeBox(ram, [0.07, 0.06, 0.125], [0, 0.39, 0], "#b8c1c5"));

    // M.2 heatsink covers, thermal-pad films and two drives.
    const ssdCovers: THREE.Group[] = [];
    const ssdCoverPositions: [number, number, number][] = [[-0.22, 0.26, -0.2], [-0.22, 0.26, -0.48]];
    ssdCoverPositions.forEach((position, index) => {
      const cover = new THREE.Group();
      cover.position.set(...position);
      makeBox(cover, [0.9, 0.075, 0.22], [0, 0, 0], "#697276", { metalness: 0.72 });
      board.add(cover);
      ssdCovers.push(cover);
      clickTarget(cover, index === 0 ? "ssd-cover-0" : "ssd-cover-1", [0, 0, 0], [1, 0.18, 0.32], hitTargets);
    });
    const ssdScrewPoints: [number, number, number][] = [
      [-0.58, 0.33, -0.2], [0.14, 0.33, -0.2], [-0.58, 0.33, -0.48], [0.14, 0.33, -0.48],
    ];
    ssdScrewPoints.forEach((position, index) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12), new THREE.MeshStandardMaterial({ color: "#c1c8c8", metalness: 0.9, roughness: 0.28 }));
      screw.rotation.x = Math.PI / 2;
      screw.position.set(...position);
      board.add(screw);
      visibleScrews.ssd.push(screw);
      clickTarget(board, ("ssd-screw-" + index) as HitKind, [position[0], position[1], position[2]], [0.14, 0.14, 0.14], hitTargets);
    });
    const films = [
      partGroup(board, "ssd-film-0", [0.76, 0.018, 0.15], "#8ac9dc", [-0.22, 0.34, -0.2], hitTargets),
      partGroup(board, "ssd-film-1", [0.76, 0.018, 0.15], "#8ac9dc", [-0.22, 0.34, -0.48], hitTargets),
    ];
    films.forEach((film) => {
      film.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          child.material.transparent = true;
          child.material.opacity = 0.72;
        }
      });
    });
    const ssdTargets = [new THREE.Vector3(-0.22, 0.22, -0.2), new THREE.Vector3(-0.22, 0.22, -0.48)];
    const ssds = [
      partGroup(board, "ssd-0", [0.76, 0.055, 0.12], propsRef.current.visuals.ssdColor, [2.35, 0.32, -0.55], hitTargets),
      partGroup(board, "ssd-1", [0.76, 0.055, 0.12], propsRef.current.visuals.ssdColor, [2.65, 0.32, -0.95], hitTargets),
    ];

    // Case frame: the open side is visible while the board is being mounted.
    const caseGroup = new THREE.Group();
    caseGroup.position.set(1.35, 0, 0);
    scene.add(caseGroup);
    const caseSurfaces = [
      makeBox(caseGroup, [4.05, 0.16, 3.15], [0, -0.11, 0], propsRef.current.visuals.caseColor, { metalness: 0.68 }),
      makeBox(caseGroup, [0.13, 2.35, 3.15], [-1.97, 1.02, 0], propsRef.current.visuals.caseColor, { opacity: 0.88, metalness: 0.58 }),
      makeBox(caseGroup, [0.13, 2.35, 3.15], [1.97, 1.02, 0], propsRef.current.visuals.caseColor, { opacity: 0.88, metalness: 0.58 }),
      makeBox(caseGroup, [4.05, 2.35, 0.13], [0, 1.02, -1.51], propsRef.current.visuals.caseColor, { opacity: 0.42, metalness: 0.6 }),
      makeBox(caseGroup, [4.05, 0.13, 0.13], [0, 2.18, 1.51], propsRef.current.visuals.caseColor, { metalness: 0.7 }),
    ];
    const caseHandle = clickTarget(caseGroup, "case-turn", [0, 2.1, 1.58], [0.42, 0.16, 0.22], hitTargets);

    const boardGrip = clickTarget(board, "board-grip", [0, 0.32, 0], [3.1, 0.05, 2.45], hitTargets);

    // Motherboard mounting screws.
    const boardScrewPoints: [number, number, number][] = [
      [-1.45, 0.24, -1.12], [1.45, 0.24, -1.12], [-1.45, 0.24, 1.12], [1.45, 0.24, 1.12],
    ];
    boardScrewPoints.forEach((position, index) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 16), new THREE.MeshStandardMaterial({ color: "#b8c1c4", metalness: 0.9 }));
      screw.position.set(...position);
      board.add(screw);
      visibleScrews.board.push(screw);
      clickTarget(board, ("board-screw-" + index) as HitKind, position, [0.16, 0.12, 0.16], hitTargets);
    });

    // CPU cooling: air tower, or the radiator first and pump block second for liquid cooling.
    const cooler = partGroup(board, "cooler", [0.83, 0.62, 0.83], propsRef.current.visuals.coolerColor, [2.55, 0.72, 0.45], hitTargets);
    const coolerFins = new THREE.Group();
    cooler.add(coolerFins);
    for (let index = 0; index < 3; index++) {
      makeBox(coolerFins, [0.86, 0.045, 0.86], [0, -0.2 + index * 0.18, 0], "#aeb8bb", { metalness: 0.76 });
    }
    const radiator = partGroup(board, "radiator", [1.05, 0.16, 0.5], propsRef.current.visuals.coolerColor, [2.7, 0.48, -1.25], hitTargets);
    const coolerScrewPoints: [number, number, number][] = [
      [-0.42, 0.91, 0.06], [0.22, 0.91, 0.06], [-0.42, 0.91, 0.7], [0.22, 0.91, 0.7],
    ];
    coolerScrewPoints.forEach((position, index) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12), new THREE.MeshStandardMaterial({ color: "#c6cccd", metalness: 0.88 }));
      screw.position.set(...position);
      board.add(screw);
      visibleScrews.cooler.push(screw);
      clickTarget(board, ("cooler-screw-" + index) as HitKind, position, [0.13, 0.12, 0.13], hitTargets);
    });

    // Two case fans, a modular PSU and the PSU-side cable plugs.
    const fans = [
      partGroup(board, "fan-0", [0.16, 0.82, 0.82], propsRef.current.visuals.fanColor, [2.7, 0.72, -0.8], hitTargets),
      partGroup(board, "fan-1", [0.16, 0.82, 0.82], propsRef.current.visuals.fanColor, [2.7, 0.72, -1.65], hitTargets),
    ];
    fans.forEach((fan) => {
      const hub = makeBox(fan, [0.08, 0.28, 0.28], [0.1, 0, 0], "#879197", { metalness: 0.75 });
      hub.rotation.z = Math.PI / 2;
    });
    const fanTargets = [new THREE.Vector3(-1.58, 0.72, -0.88), new THREE.Vector3(-1.58, 0.72, -0.05)];

    const psu = partGroup(board, "psu", [0.78, 0.48, 0.78], propsRef.current.visuals.psuColor, [2.8, 0.42, 1.15], hitTargets);
    makeBox(psu, [0.22, 0.3, 0.55], [-0.42, 0.04, 0], "#111619", { metalness: 0.55 });
    const psuScrewPoints: [number, number, number][] = [
      [0.85, 0.72, 0.58], [1.55, 0.72, 0.58], [0.85, 0.72, 1.28], [1.55, 0.72, 1.28],
    ];
    psuScrewPoints.forEach((position, index) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12), new THREE.MeshStandardMaterial({ color: "#aeb8bb", metalness: 0.9 }));
      screw.position.set(...position);
      board.add(screw);
      visibleScrews.psu.push(screw);
      clickTarget(board, ("psu-screw-" + index) as HitKind, position, [0.13, 0.12, 0.13], hitTargets);
    });
    const psuCableTargets = [
      new THREE.Vector3(1.18, 0.72, 0.86), new THREE.Vector3(1.18, 0.72, 1.03), new THREE.Vector3(1.18, 0.72, 1.2),
    ];
    const psuCables = [
      partGroup(board, "psu-cable-0", [0.24, 0.15, 0.15], "#d3d7d6", [2.45, 0.42, 0.85], hitTargets),
      partGroup(board, "psu-cable-1", [0.24, 0.15, 0.15], "#e0bd75", [2.6, 0.42, 1.15], hitTargets),
      partGroup(board, "psu-cable-2", [0.24, 0.15, 0.15], "#d4d9dc", [2.75, 0.42, 1.45], hitTargets),
    ];

    // Five cable ends: 24-pin ATX, CPU EPS, GPU power, cooler/pump and case-fan header.
    const gpu = partGroup(board, "gpu", [2.25, 0.28, 0.68], propsRef.current.visuals.gpuColor, [2.6, 0.52, -0.62], hitTargets);
    makeBox(gpu, [1.5, 0.04, 0.55], [0, 0.17, 0], "#59636a", { metalness: 0.62 });
    const gpuRetainer = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12), new THREE.MeshStandardMaterial({ color: "#c3cbcb", metalness: 0.9 }));
    gpuRetainer.position.set(-1.15, 0.55, -0.78);
    board.add(gpuRetainer);
    visibleScrews.gpu.push(gpuRetainer);
    clickTarget(board, "gpu-screw", [-1.15, 0.55, -0.78], [0.17, 0.12, 0.17], hitTargets);
    const componentCableTargets = [
      new THREE.Vector3(1.45, 0.28, 0.92),   // 24-pin ATX
      new THREE.Vector3(-1.25, 0.26, 1.0),   // CPU EPS
      new THREE.Vector3(-0.02, 0.6, -0.78),  // GPU power
      new THREE.Vector3(-0.42, 0.25, 0.38),  // CPU cooler / pump header
      new THREE.Vector3(1.28, 0.25, -0.35),  // Case-fan header
    ];
    const componentCables = [
      partGroup(board, "component-cable-0", [0.23, 0.13, 0.15], "#d6d9d7", [1.9, 0.45, 1.0], hitTargets),
      partGroup(board, "component-cable-1", [0.23, 0.13, 0.15], "#e0bd75", [2.05, 0.45, 1.0], hitTargets),
      partGroup(board, "component-cable-2", [0.23, 0.13, 0.15], "#d6d9d7", [2.2, 0.45, 1.0], hitTargets),
      partGroup(board, "component-cable-3", [0.23, 0.13, 0.15], "#87949a", [2.35, 0.45, 1.0], hitTargets),
      partGroup(board, "component-cable-4", [0.23, 0.13, 0.15], "#c7a56c", [2.5, 0.45, 1.0], hitTargets),
    ];
    const cableGroup = new THREE.Group();
    board.add(cableGroup);
    const cableMaterial = new THREE.MeshStandardMaterial({ color: "#202326", roughness: 0.72 });
    const cableRoutes = [
      [[1.2, 0.52, 1.1], [1.5, 0.66, 0.82], [1.35, 0.62, 0.92]],
      [[1.2, 0.52, 1.1], [0.9, 0.7, 0.8], [-1.25, 0.62, 1.0]],
      [[1.2, 0.52, 1.1], [0.9, 0.8, 0.2], [-0.02, 0.85, -0.78]],
      [[1.2, 0.52, 1.1], [0.8, 0.68, -0.1], [-0.42, 0.62, 0.38]],
      [[1.2, 0.52, 1.1], [1.0, 0.68, -0.1], [1.28, 0.62, -0.35]],
    ];
    cableRoutes.forEach((points) => {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(point[0], point[1], point[2])));
      cableGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.032, 8, false), cableMaterial));
    });

    // A routed cable set replaces the loose pre-management wiring after the one-click tie action.
    const tidyCableGroup = new THREE.Group();
    board.add(tidyCableGroup);
    const tidyCableRoutes = [
      [[1.2, 0.52, 1.1], [1.36, 0.5, 1.02], [1.42, 0.38, 0.98], [1.45, 0.28, 0.92]],
      [[1.2, 0.52, 1.1], [0.4, 0.62, 1.18], [-0.72, 0.5, 1.08], [-1.25, 0.26, 1.0]],
      [[1.2, 0.52, 1.1], [0.9, 0.62, 0.18], [0.3, 0.65, -0.4], [-0.02, 0.6, -0.78]],
      [[1.2, 0.52, 1.1], [0.65, 0.52, 0.82], [0.1, 0.45, 0.5], [-0.42, 0.25, 0.38]],
      [[1.2, 0.52, 1.1], [1.34, 0.5, 0.5], [1.32, 0.4, 0.08], [1.28, 0.25, -0.35]],
    ];
    tidyCableRoutes.forEach((points) => {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(point[0], point[1], point[2])));
      tidyCableGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.022, 8, false), cableMaterial));
    });

    const tieGroup = new THREE.Group();
    board.add(tieGroup);
    [0.2, 0.52, 0.84].forEach((z) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 24), new THREE.MeshStandardMaterial({ color: "#65727a" }));
      tie.position.set(1.12, 0.68, z);
      tieGroup.add(tie);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.2, 0.1, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 3.8;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI * 0.48;

    const ray = createPointerRaycaster(camera, renderer.domElement);
    let drag: { object: THREE.Group; kind: HitKind; offset: THREE.Vector3; target: THREE.Vector3; origin: THREE.Vector3; plane: THREE.Plane } | null = null;
    let lastPhase = propsRef.current.phase;
    let highestStage = -1;
    let cpuCoverRemoved = false;
    let lastVisualSignature = "";
    let ramLocksOpened = [false, false];
    let ramPlaced = [false, false];
    let ssdScrewsRemoved = [false, false, false, false];
    let ssdCoversOpened = [false, false];
    let ssdFilmsRemoved = [false, false];
    let ssdPlaced = [false, false];
    let ssdCoversClosed = [false, false];
    let ssdScrewsSecured = [false, false, false, false];
    let boardScrews = [false, false, false, false];
    let coolerPlaced = false;
    let radiatorPlaced = false;
    let coolerScrews = [false, false, false, false];
    let fanPlaced = [false, false];
    let psuPlaced = false;
    let psuScrews = [false, false, false, false];
    let psuCablesConnected = [false, false, false];
    let gpuPlaced = false;
    let gpuScrewed = false;
    let caseTurned = false;
    let componentCablesConnected = [false, false, false, false, false];
    let animationFrame = 0;
    let lastTime = 0;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const getPlane = () => {
      const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(board.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const point = board.getWorldPosition(new THREE.Vector3()).add(normal.clone().multiplyScalar(0.28));
      return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point);
    };
    const pointerOnBoardPlane = (event: PointerEvent) => {
      ray.update(event);
      return ray.raycaster.ray.intersectPlane(getPlane(), new THREE.Vector3());
    };
    const near = (object: THREE.Object3D, target: THREE.Vector3, distance = 0.52) => object.position.distanceTo(target) <= distance;
    const updateScrew = (kind: HitKind) => {
      const category = kind.startsWith("ssd-screw-") ? "ssd"
        : kind.startsWith("board-screw-") ? "board"
        : kind.startsWith("cooler-screw-") ? "cooler"
        : kind.startsWith("psu-screw-") ? "psu"
        : kind === "gpu-screw" ? "gpu" : null;
      if (!category) return;
      const index = category === "gpu" ? 0 : Number(kind.slice(-1));
      const screw = visibleScrews[category][index];
      if (screw) {
        screw.rotation.y += 0.85;
        screw.scale.setScalar(0.72);
      }
    };
    const onClickTarget = (kind: HitKind) => {
      const current = propsRef.current.phase;
      if (kind === "socket-lever" && current === "cpu-open") {
        propsRef.current.onPhaseChange("cpu-place");
        return;
      }
      if (kind === "socket-lever" && current === "cpu-close") {
        cpuCoverRemoved = true;
        propsRef.current.onPhaseChange("select-memory");
        return;
      }
      if (current === "memory-install" && kind === "ram-lock-0") {
        ramLocksOpened[0] = !ramLocksOpened[0];
        ramLocks[0].rotation.z = ramLocksOpened[0] ? -0.65 : 0;
        return;
      }
      if (current === "memory-install" && kind === "ram-lock-1") {
        ramLocksOpened[1] = !ramLocksOpened[1];
        ramLocks[1].rotation.z = ramLocksOpened[1] ? -0.65 : 0;
        return;
      }
      if (current === "ssd-open" && kind.startsWith("ssd-screw-")) {
        const index = Number(kind.slice(-1));
        ssdScrewsRemoved[index] = true;
        updateScrew(kind);
        if (ssdScrewsRemoved.every(Boolean)) {
          // The four retaining screws are removed; the two heatsink covers can now swing open.
        }
        return;
      }
      if (current === "ssd-open" && kind === "ssd-cover-0" && ssdScrewsRemoved.every(Boolean)) {
        ssdCoversOpened[0] = true;
        ssdCovers[0].rotation.x = -0.95;
        if (ssdCoversOpened.every(Boolean)) propsRef.current.onPhaseChange("ssd-film");
        return;
      }
      if (current === "ssd-open" && kind === "ssd-cover-1" && ssdScrewsRemoved.every(Boolean)) {
        ssdCoversOpened[1] = true;
        ssdCovers[1].rotation.x = -0.95;
        if (ssdCoversOpened.every(Boolean)) propsRef.current.onPhaseChange("ssd-film");
        return;
      }
      if (current === "ssd-close" && (kind === "ssd-cover-0" || kind === "ssd-cover-1")) {
        const index = kind === "ssd-cover-0" ? 0 : 1;
        ssdCoversClosed[index] = true;
        ssdCovers[index].rotation.x = 0;
        return;
      }
      if (current === "ssd-close" && kind.startsWith("ssd-screw-") && ssdCoversClosed.every(Boolean)) {
        const index = Number(kind.slice(-1));
        ssdScrewsSecured[index] = true;
        updateScrew(kind);
        if (ssdScrewsSecured.every(Boolean)) propsRef.current.onPhaseChange("select-case");
        return;
      }
      if (current === "board-screw" && kind.startsWith("board-screw-")) {
        const index = Number(kind.slice(-1));
        boardScrews[index] = true;
        updateScrew(kind);
        if (boardScrews.every(Boolean)) propsRef.current.onPhaseChange("select-cooler");
        return;
      }
      if (current === "cooler-install" && kind.startsWith("cooler-screw-") && coolerPlaced && (propsRef.current.coolerType === "air" || radiatorPlaced)) {
        const index = Number(kind.slice(-1));
        coolerScrews[index] = true;
        updateScrew(kind);
        if (coolerScrews.every(Boolean)) propsRef.current.onPhaseChange("select-fan");
        return;
      }
      if (current === "psu-install" && kind.startsWith("psu-screw-") && psuPlaced) {
        const index = Number(kind.slice(-1));
        psuScrews[index] = true;
        updateScrew(kind);
        if (psuScrews.every(Boolean)) propsRef.current.onPhaseChange("psu-cables");
        return;
      }
      if (current === "case-turn" && kind === "case-turn") {
        caseTurned = true;
        propsRef.current.onPhaseChange("gpu-install");
        return;
      }
      if (current === "gpu-install" && kind === "gpu-screw" && gpuPlaced) {
        gpuScrewed = true;
        updateScrew(kind);
        propsRef.current.onPhaseChange("component-cables");
      }
    };

    const canInteract = (kind: HitKind, current: AssemblyPhase) => {
      if (current === "cpu-open" || current === "cpu-close") return kind === "socket-lever";
      if (current === "cpu-place") return kind === "cpu";
      if (current === "memory-install") {
        if (kind === "ram-lock-0") return !ramPlaced[0];
        if (kind === "ram-lock-1") return !ramPlaced[1];
        if (kind === "ram-0") return ramLocksOpened[0] && !ramPlaced[0];
        if (kind === "ram-1") return ramLocksOpened[1] && !ramPlaced[1];
        return false;
      }
      if (current === "ssd-open") {
        if (kind.startsWith("ssd-screw-")) return !ssdScrewsRemoved[Number(kind.slice(-1))];
        if (kind === "ssd-cover-0") return ssdScrewsRemoved.every(Boolean) && !ssdCoversOpened[0];
        if (kind === "ssd-cover-1") return ssdScrewsRemoved.every(Boolean) && !ssdCoversOpened[1];
        return false;
      }
      if (current === "ssd-film") return kind === "ssd-film-0" ? !ssdFilmsRemoved[0] : kind === "ssd-film-1" ? !ssdFilmsRemoved[1] : false;
      if (current === "ssd-install") return kind === "ssd-0" ? !ssdPlaced[0] : kind === "ssd-1" ? !ssdPlaced[1] : false;
      if (current === "ssd-close") {
        if (kind === "ssd-cover-0") return !ssdCoversClosed[0];
        if (kind === "ssd-cover-1") return !ssdCoversClosed[1];
        if (kind.startsWith("ssd-screw-")) return ssdCoversClosed.every(Boolean) && !ssdScrewsSecured[Number(kind.slice(-1))];
        return false;
      }
      if (current === "board-install") return kind === "board-grip";
      if (current === "board-screw") return kind.startsWith("board-screw-") && !boardScrews[Number(kind.slice(-1))];
      if (current === "cooler-install") {
        if (kind === "cooler") return !coolerPlaced;
        if (kind === "radiator") return propsRef.current.coolerType === "liquid" && !radiatorPlaced;
        if (kind.startsWith("cooler-screw-")) return coolerPlaced && (propsRef.current.coolerType === "air" || radiatorPlaced) && !coolerScrews[Number(kind.slice(-1))];
        return false;
      }
      if (current === "fan-install") return kind === "fan-0" ? !fanPlaced[0] : kind === "fan-1" ? !fanPlaced[1] : false;
      if (current === "psu-install") {
        if (kind === "psu") return !psuPlaced;
        return kind.startsWith("psu-screw-") && psuPlaced && !psuScrews[Number(kind.slice(-1))];
      }
      if (current === "psu-cables") return kind.startsWith("psu-cable-") && !psuCablesConnected[Number(kind.slice(-1))];
      if (current === "case-turn") return kind === "case-turn";
      if (current === "gpu-install") {
        if (kind === "gpu") return !gpuPlaced;
        return kind === "gpu-screw" && gpuPlaced && !gpuScrewed;
      }
      if (current === "component-cables") return kind.startsWith("component-cable-") && !componentCablesConnected[Number(kind.slice(-1))];
      return false;
    };

    const pointerDown = (event: PointerEvent) => {
      const current = propsRef.current.phase;
      if (current === "idle" || current === "complete" || current === "cable-management") return;
      ray.update(event);
      const interactiveTargets = hitTargets.filter((target) => canInteract(target.kind, current));
      const hits = ray.raycaster.intersectObjects(interactiveTargets.map((target) => target.mesh), true);
      if (hits.length === 0) return;
      const hit = hits[0].object;
      const record = interactiveTargets.find((target) => target.mesh === hit);
      if (!record) return;
      if (record.kind === "socket-lever" || record.kind.startsWith("ram-lock-") ||
          record.kind.startsWith("ssd-screw-") || record.kind.startsWith("ssd-cover-") ||
          record.kind.startsWith("board-screw-") || record.kind.startsWith("cooler-screw-") ||
          record.kind.startsWith("psu-screw-") || record.kind === "case-turn" ||
          record.kind === "gpu-screw") {
        onClickTarget(record.kind);
        return;
      }
      const canDrag =
        (current === "cpu-place" && record.kind === "cpu") ||
        (current === "memory-install" && (record.kind === "ram-0" || record.kind === "ram-1") && ramLocksOpened[Number(record.kind.slice(-1))]) ||
        (current === "ssd-film" && (record.kind === "ssd-film-0" || record.kind === "ssd-film-1")) ||
        (current === "ssd-install" && (record.kind === "ssd-0" || record.kind === "ssd-1")) ||
        (current === "board-install" && record.kind === "board-grip") ||
        (current === "cooler-install" && (record.kind === "cooler" || record.kind === "radiator")) ||
        (current === "fan-install" && (record.kind === "fan-0" || record.kind === "fan-1")) ||
        (current === "psu-install" && record.kind === "psu") ||
        (current === "psu-cables" && (record.kind === "psu-cable-0" || record.kind === "psu-cable-1" || record.kind === "psu-cable-2")) ||
        (current === "gpu-install" && record.kind === "gpu") ||
        (current === "component-cables" && record.kind.startsWith("component-cable-"));
      if (!canDrag) return;

      let object = record.object;
      if (record.kind === "board-grip") object = board;
      if (!object) return;
      if (current === "board-install" && object !== board) return;
      if (current === "ssd-film" && ssdFilmsRemoved[Number(record.kind.slice(-1))]) return;
      if (current === "ssd-install" && ssdPlaced[Number(record.kind.slice(-1))]) return;
      if (current === "memory-install" && ramPlaced[Number(record.kind.slice(-1))]) return;
      if (current === "fan-install" && fanPlaced[Number(record.kind.slice(-1))]) return;
      if (current === "psu-cables" && psuCablesConnected[Number(record.kind.slice(-1))]) return;
      if (current === "component-cables" && componentCablesConnected[Number(record.kind.slice(-1))]) return;

      const dragPlane = getPlane();
      const worldPoint = ray.raycaster.ray.intersectPlane(dragPlane, new THREE.Vector3());
      if (!worldPoint) return;
      const localPoint = object.parent ? object.parent.worldToLocal(worldPoint.clone()) : worldPoint;
      const offset = object.position.clone().sub(localPoint);
      let target = new THREE.Vector3();
      if (record.kind.startsWith("ram-")) target.copy(ramTargets[Number(record.kind.slice(-1))]);
      else if (record.kind.startsWith("ssd-film-")) target.set(2.9, 0.42, -0.1);
      else if (record.kind.startsWith("ssd-")) target.copy(ssdTargets[Number(record.kind.slice(-1))]);
      else if (record.kind === "board-grip") target.set(1.35, 0, 0);
      else if (record.kind === "cooler") target.set(-0.1, 0.84, 0.38);
      else if (record.kind === "radiator") target.set(-1.25, 0.65, -0.92);
      else if (record.kind.startsWith("fan-")) target.copy(fanTargets[Number(record.kind.slice(-1))]);
      else if (record.kind === "psu") target.set(1.2, 0.42, 0.95);
      else if (record.kind.startsWith("psu-cable-")) target.copy(psuCableTargets[Number(record.kind.slice(-1))]);
      else if (record.kind === "gpu") target.set(-0.02, 0.28, -0.78);
      else if (record.kind.startsWith("component-cable-")) target.copy(componentCableTargets[Number(record.kind.slice(-1))]);
      else if (record.kind === "cpu") target.set(-0.1, 0.54, 0.38);
      drag = { object, kind: record.kind, offset, target, origin: object.position.clone(), plane: dragPlane };
      controls.enabled = false;
      renderer.domElement.setPointerCapture(event.pointerId);
    };

    const pointerMove = (event: PointerEvent) => {
      if (!drag) return;
      ray.update(event);
      const worldPoint = ray.raycaster.ray.intersectPlane(drag.plane, new THREE.Vector3());
      if (!worldPoint || !drag.object.parent) return;
      const localPoint = drag.object.parent.worldToLocal(worldPoint.clone());
      drag.object.position.copy(localPoint.add(drag.offset));
    };

    const pointerUp = () => {
      if (!drag) return;
      const currentDrag = drag;
      drag = null;
      controls.enabled = true;
      const current = propsRef.current.phase;
      if (currentDrag.object.position.distanceTo(currentDrag.target) > (currentDrag.kind === "board-grip" ? 0.95 : 0.62)) {
        currentDrag.object.position.copy(currentDrag.origin);
        return;
      }
      currentDrag.object.position.copy(currentDrag.target);

      if (current === "cpu-place" && currentDrag.kind === "cpu") {
        cpu.rotation.y = 0;
        propsRef.current.onPhaseChange("cpu-close");
      }
      if (current === "memory-install" && currentDrag.kind.startsWith("ram-")) {
        const index = Number(currentDrag.kind.slice(-1));
        ramPlaced[index] = true;
        ramLocks[index].rotation.z = 0;
        if (ramPlaced.every(Boolean)) propsRef.current.onPhaseChange("select-ssd");
      }
      if (current === "ssd-film" && currentDrag.kind.startsWith("ssd-film-")) {
        const index = Number(currentDrag.kind.slice(-1));
        ssdFilmsRemoved[index] = true;
        if (ssdFilmsRemoved.every(Boolean)) propsRef.current.onPhaseChange("ssd-install");
      }
      if (current === "ssd-install" && currentDrag.kind.startsWith("ssd-")) {
        const index = Number(currentDrag.kind.slice(-1));
        ssdPlaced[index] = true;
        if (ssdPlaced.every(Boolean)) propsRef.current.onPhaseChange("ssd-close");
      }
      if (current === "board-install" && currentDrag.kind === "board-grip") {
        // Install the ATX board upright on the case tray. When the case is laid
        // on its side later, this quarter-turn brings the board level for GPU work.
        caseGroup.attach(board);
        // The board starts flat on the workbench (X-Z). Rotate it upright into
        // the case's X-Y mounting plane, facing the open side (+Z).
        board.rotation.set(Math.PI / 2, 0, 0);
        board.scale.setScalar(0.7);
        board.position.set(0, 1.1, -1.2);
        propsRef.current.onPhaseChange("board-screw");
      }
      if (current === "cooler-install" && currentDrag.kind === "radiator") {
        radiatorPlaced = true;
        if (propsRef.current.coolerType === "air") propsRef.current.onPhaseChange("select-fan");
      }
      if (current === "cooler-install" && currentDrag.kind === "cooler") {
        coolerPlaced = true;
        if (propsRef.current.coolerType === "air" || radiatorPlaced) {
          // Four cooler mounting screws are now interactive.
        }
      }
      if (current === "fan-install" && currentDrag.kind.startsWith("fan-")) {
        const index = Number(currentDrag.kind.slice(-1));
        fanPlaced[index] = true;
        if (fanPlaced.every(Boolean)) propsRef.current.onPhaseChange("select-psu");
      }
      if (current === "psu-install" && currentDrag.kind === "psu") {
        psuPlaced = true;
      }
      if (current === "psu-cables" && currentDrag.kind.startsWith("psu-cable-")) {
        const index = Number(currentDrag.kind.slice(-1));
        psuCablesConnected[index] = true;
        if (psuCablesConnected.every(Boolean)) propsRef.current.onPhaseChange("select-gpu");
      }
      if (current === "gpu-install" && currentDrag.kind === "gpu") {
        gpuPlaced = true;
      }
      if (current === "component-cables" && currentDrag.kind.startsWith("component-cable-")) {
        const index = Number(currentDrag.kind.slice(-1));
        componentCablesConnected[index] = true;
        if (componentCablesConnected.every(Boolean)) propsRef.current.onPhaseChange("cable-management");
      }
    };

    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);

    const phaseIndex: Record<string, number> = {
      "idle": -1, "complete": 18, "cable-management": 17, "cpu-open": 0, "cpu-place": 1, "cpu-close": 2, "memory-install": 3,
      "ssd-open": 4, "ssd-film": 5, "ssd-install": 6, "ssd-close": 7,
      "board-install": 8, "board-screw": 9, "cooler-install": 10, "fan-install": 11,
      "psu-install": 12, "psu-cables": 13, "case-turn": 14, "gpu-install": 15, "component-cables": 16,
    };
    const animate = (time: number) => {
      animationFrame = window.requestAnimationFrame(animate);
      const delta = Math.min((time - (lastTime || time)) / 1000, 0.05);
      lastTime = time;
      const current = propsRef.current.phase;
      const index = phaseIndex[current] ?? -1;
      highestStage = Math.max(highestStage, index);
      const show = (minimum: number) => highestStage >= minimum;
      const v = propsRef.current.visuals;
      const visualSignature = Object.values(v).join("|");
      if (visualSignature !== lastVisualSignature) {
        const tintFirstMesh = (group: THREE.Group, color: string) => {
          const mesh = group.children.find((child): child is THREE.Mesh =>
            child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial
          );
          if (mesh && mesh.material instanceof THREE.MeshStandardMaterial) mesh.material.color.set(color);
        };
        rams.forEach((group) => tintFirstMesh(group, v.memoryColor));
        ssds.forEach((group) => tintFirstMesh(group, v.ssdColor));
        fans.forEach((group) => tintFirstMesh(group, v.fanColor));
        tintFirstMesh(cooler, v.coolerColor);
        tintFirstMesh(radiator, v.coolerColor);
        tintFirstMesh(psu, v.psuColor);
        tintFirstMesh(gpu, v.gpuColor);
        caseSurfaces.forEach((mesh) => {
          if (mesh.material instanceof THREE.MeshStandardMaterial) mesh.material.color.set(v.caseColor);
        });
        lastVisualSignature = visualSignature;
      }
      const opening = current === "cpu-place" || current === "cpu-close";
      socket.lever.rotation.z = THREE.MathUtils.damp(socket.lever.rotation.z, opening ? -1.18 : 0, 8, delta);
      socket.hingePivot.rotation.x = THREE.MathUtils.damp(socket.hingePivot.rotation.x, opening ? -0.72 : 0, 7, delta);
      const coverMaterial = socket.protectiveCover.material as THREE.MeshStandardMaterial;
      const coverTarget = cpuCoverRemoved || opening ? 0 : 0.92;
      coverMaterial.opacity = THREE.MathUtils.damp(coverMaterial.opacity, coverTarget, 5, delta);
      socket.protectiveCover.visible = coverMaterial.opacity > 0.025;

      ramLocks.forEach((lock, idx) => {
        lock.rotation.z = THREE.MathUtils.damp(lock.rotation.z, ramLocksOpened[idx] ? -0.65 : 0, 10, delta);
      });
      rams.forEach((ram) => { ram.visible = show(3); });
      ramLocks.forEach((lock) => { lock.visible = current === "memory-install"; });
      ssdCovers.forEach((cover) => { cover.visible = show(4); });
      films.forEach((film, idx) => { film.visible = current === "ssd-film" && !ssdFilmsRemoved[idx]; });
      ssds.forEach((ssd) => { ssd.visible = show(6); });
      caseGroup.visible = show(8);
      caseGroup.rotation.x = THREE.MathUtils.damp(caseGroup.rotation.x, caseTurned ? -Math.PI / 2 : 0, 5, delta);
      visibleScrews.ssd.forEach((screw) => { screw.visible = show(4); });
      visibleScrews.board.forEach((screw) => { screw.visible = show(9); });
      visibleScrews.cooler.forEach((screw) => { screw.visible = show(10); });
      visibleScrews.psu.forEach((screw) => { screw.visible = show(12); });
      visibleScrews.gpu.forEach((screw) => { screw.visible = show(15); });
      boardGrip.visible = current === "board-install";
      cooler.visible = show(10);
      cooler.scale.setScalar(propsRef.current.coolerType === "liquid" ? 0.56 : 1);
      coolerFins.visible = propsRef.current.coolerType === "air";
      radiator.visible = show(10) && propsRef.current.coolerType === "liquid";
      fans.forEach((fan) => { fan.visible = show(11); });
      psu.visible = show(12);
      psuCables.forEach((cable) => { cable.visible = show(13); });
      gpu.visible = show(15);
      componentCables.forEach((cable) => { cable.visible = show(16); });
      cableGroup.visible = show(13) && current !== "complete";
      tidyCableGroup.visible = current === "complete";
      tieGroup.visible = current === "complete" || current === "cable-management";
      const tieScale = current === "complete" ? 1 : current === "cable-management" ? 0.38 : 0;
      tieGroup.scale.setScalar(THREE.MathUtils.damp(tieGroup.scale.x, tieScale, 5, delta));
      if (current !== lastPhase) {
        lastPhase = current;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate(0);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial && material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [motherboardId, cpuId]);

  return <div className="pc-workbench" ref={hostRef} data-error="" />;
}
