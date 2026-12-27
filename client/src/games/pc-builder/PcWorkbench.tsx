import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createCpu } from "./CpuModel";
import { createMotherboard } from "./MotherboardModel";
import { createCpuSocket } from "./CpuSocket";
import { cpuDropPosition, createPointerRaycaster } from "./PcInteraction";
import { getCpu, getMotherboard, type CpuId, type MotherboardId } from "./hardwareCatalog";

export type AssemblyPhase = "board-selected" | "cpu-selected" | "socket-opening" | "cpu-placement" | "cpu-placed-open" | "socket-closing" | "cpu-installed" | "memory-installed" | "ssd-installed" | "case-ready" | "board-mounted" | "cooler-installed" | "fans-installed" | "psu-installed" | "power-connected" | "gpu-installed" | "all-cables-connected" | "complete";
const PHASES: AssemblyPhase[] = ["board-selected","cpu-selected","socket-opening","cpu-placement","cpu-placed-open","socket-closing","cpu-installed","memory-installed","ssd-installed","case-ready","board-mounted","cooler-installed","fans-installed","psu-installed","power-connected","gpu-installed","all-cables-connected","complete"];

interface Props {
  motherboardId: MotherboardId;
  cpuId: CpuId | null;
  phase: AssemblyPhase;
  onLever: () => void;
  onCpuPlaced: () => void;
  onAnimationComplete: (phase: "cpu-placement" | "cpu-installed") => void;
}

export default function PcWorkbench({ motherboardId, cpuId, phase, onLever, onCpuPlaced, onAnimationComplete }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ motherboardId, cpuId, phase, onLever, onCpuPlaced, onAnimationComplete });
  propsRef.current = { motherboardId, cpuId, phase, onLever, onCpuPlaced, onAnimationComplete };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      host.dataset.error = "WebGLを利用できません";
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9eeeb");
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(4.5, 5.1, 5.7);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-label", "3D PC組み立て作業台。レバーをクリックしCPUをドラッグしてください");
    host.replaceChildren(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#ffffff", "#65716c", 2.1));
    const key = new THREE.DirectionalLight("#fff5df", 3.2);
    key.position.set(3.5, 7, 4); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight("#d4e6f0", 1.2);
    fill.position.set(-4, 4, -2); scene.add(fill);

    const table = new THREE.Mesh(new THREE.BoxGeometry(8, 0.22, 6), new THREE.MeshStandardMaterial({ color: "#d7ded9", roughness: 0.86 }));
    table.position.y = -0.2; table.receiveShadow = true; scene.add(table);

    const boardProduct = getMotherboard(propsRef.current.motherboardId);
    const board = createMotherboard(boardProduct);
    board.position.set(0, 0, 0);
    scene.add(board);

    const socket = createCpuSocket();
    socket.group.position.set(-0.1, 0.16, 0.38);
    board.add(socket.group);

    const addPart = (parent: THREE.Group, size: [number,number,number], position: [number,number,number], color: string) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({color,roughness:0.48,metalness:0.45}));
      mesh.position.set(...position); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
    };
    const ramGroup=new THREE.Group(); board.add(ramGroup);
    for(const x of [1.18,1.5]) { addPart(ramGroup,[0.095,0.72,0.12],[x,0.52,-0.08],"#252c32"); addPart(ramGroup,[0.07,0.06,0.125],[x,0.91,-0.08],"#b8c1c5"); }
    const ssdGroup=new THREE.Group(); board.add(ssdGroup); addPart(ssdGroup,[0.78,0.055,0.12],[-0.22,0.27,-0.2],"#252c32");
    const coolerGroup=new THREE.Group(); board.add(coolerGroup); addPart(coolerGroup,[0.9,0.28,0.9],[-0.1,0.82,0.38],"#747e82");
    const fanGroup=new THREE.Group(); board.add(fanGroup);
    for(const z of [-0.85,-0.25]) addPart(fanGroup,[0.12,0.82,0.82],[-1.15,0.72,z],"#252c32");
    const psuGroup=new THREE.Group(); board.add(psuGroup); addPart(psuGroup,[0.72,0.42,0.72],[1.15,0.38,0.9],"#252c32");
    const gpuGroup=new THREE.Group(); board.add(gpuGroup); addPart(gpuGroup,[2.35,0.3,0.72],[-0.02,0.48,-0.78],"#303940");
    const cableGroup=new THREE.Group(); board.add(cableGroup);
    const cableMaterial=new THREE.MeshStandardMaterial({color:"#202326",roughness:0.7});
    const routes=[[[1.48,0.32,0.92],[1.7,0.65,0.55],[1.35,0.75,0.1]], [[-1.25,0.28,1],[-1.45,0.65,0.7],[-0.8,0.7,0.45]], [[-0.02,0.7,-0.78],[0.4,0.85,-0.5],[0.9,0.65,0.3]]];
    for(const points of routes){const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(point[0],point[1],point[2])));cableGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,0.025,8,false),cableMaterial));}
    const tieGroup=new THREE.Group(); board.add(tieGroup);
    for(const z of [0.18,0.52]){const tie=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.018,8,24),new THREE.MeshStandardMaterial({color:"#647078"}));tie.position.set(1.2,0.73,z);tieGroup.add(tie);}
    const caseGroup=new THREE.Group();
    const caseShell=new THREE.Mesh(new THREE.BoxGeometry(3.8,2.7,2.95),new THREE.MeshStandardMaterial({color:"#58636a",transparent:true,opacity:0.16,metalness:0.5,roughness:0.4}));
    caseShell.position.set(0,1.15,0);caseGroup.add(caseShell);scene.add(caseGroup);
    let cpu: THREE.Group | null = null;
    const makeSelectedCpu = () => {
      if (cpu) {
        board.remove(cpu);
        cpu.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const mats = Array.isArray(o.material) ? o.material : [o.material]; mats.forEach(m => m.dispose()); } });
        cpu = null;
      }
      const id = propsRef.current.cpuId;
      if (!id) return;
      cpu = createCpu(getCpu(id));
      cpu.position.set(-1.9, 0.54, 0.4);
      cpu.rotation.y = -0.18;
      board.add(cpu);
    };
    makeSelectedCpu();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.1, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 3.8; controls.maxDistance = 9;
    controls.maxPolarAngle = Math.PI * 0.48;

    const ray = createPointerRaycaster(camera, renderer.domElement);
    let dragging = false;
    let leverAnimating = false;
    let lastPhase = propsRef.current.phase;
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
    observer.observe(host); resize();

    const pointerDown = (event: PointerEvent) => {
      ray.update(event);
      const hits = ray.raycaster.intersectObjects([socket.hitTarget, ...(cpu ? [cpu] : [])], true);
      const leverHit = hits.find(hit => hit.object.userData.kind === "socket-lever");
      if (leverHit && (propsRef.current.phase === "cpu-selected" || propsRef.current.phase === "cpu-placed-open") && !leverAnimating) {
        propsRef.current.onLever();
        return;
      }
      if (cpu && propsRef.current.phase === "cpu-placement" && hits.some(hit => cpu && (hit.object === cpu || cpu.getObjectById(hit.object.id)))) {
        dragging = true;
        controls.enabled = false;
        renderer.domElement.setPointerCapture(event.pointerId);
      }
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragging || !cpu) return;
      const position = cpuDropPosition(event, camera, renderer.domElement);
      if (position) {
        cpu.position.x = THREE.MathUtils.clamp(position.x, -2.1, 2.1);
        cpu.position.z = THREE.MathUtils.clamp(position.z, -1.6, 1.6);
        cpu.position.y = 0.54;
      }
    };
    const pointerUp = () => {
      if (!dragging || !cpu) return;
      dragging = false; controls.enabled = true;
      const target = new THREE.Vector3(-0.1, 0.54, 0.38);
      if (cpu.position.distanceTo(target) < 0.82) {
        cpu.position.copy(target);
        cpu.rotation.y = 0;
        propsRef.current.onCpuPlaced();
      }
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);

    const animate = (time: number) => {
      animationFrame = window.requestAnimationFrame(animate);
      const delta = Math.min((time - (lastTime || time)) / 1000, 0.05);
      lastTime = time;
      const current = propsRef.current.phase;
      const stageIndex=PHASES.indexOf(current);
      ramGroup.visible=stageIndex>=PHASES.indexOf("memory-installed");
      ssdGroup.visible=stageIndex>=PHASES.indexOf("ssd-installed");
      caseGroup.visible=stageIndex>=PHASES.indexOf("case-ready");
      coolerGroup.visible=stageIndex>=PHASES.indexOf("cooler-installed");
      fanGroup.visible=stageIndex>=PHASES.indexOf("fans-installed");
      psuGroup.visible=stageIndex>=PHASES.indexOf("psu-installed");
      cableGroup.visible=stageIndex>=PHASES.indexOf("power-connected");
      gpuGroup.visible=stageIndex>=PHASES.indexOf("gpu-installed");
      tieGroup.visible=stageIndex>=PHASES.indexOf("complete");
      if (current !== lastPhase) {
        if (current === "socket-opening" || current === "socket-closing") leverAnimating = true;
        lastPhase = current;
      }
      const opening = current === "socket-opening" || current === "cpu-placement" || current === "cpu-placed-open";
      const leverTarget = opening ? -1.18 : 0;
      socket.lever.rotation.z = THREE.MathUtils.damp(socket.lever.rotation.z, leverTarget, 8, delta);
      socket.hingePivot.rotation.x = THREE.MathUtils.damp(socket.hingePivot.rotation.x, opening ? -0.72 : 0, 7, delta);
      const coverTarget = current === "socket-closing" || PHASES.indexOf(current) >= PHASES.indexOf("cpu-installed") ? 0 : 0.92;
      const coverMaterial = socket.protectiveCover.material as THREE.MeshStandardMaterial;
      coverMaterial.opacity = THREE.MathUtils.damp(coverMaterial.opacity, coverTarget, 5, delta);
      socket.protectiveCover.visible = coverMaterial.opacity > 0.025;
      if (cpu && !dragging && current === "cpu-installed") {
        cpu.position.lerp(new THREE.Vector3(-0.1, 0.54, 0.38), 0.2);
      }
      if (leverAnimating && Math.abs(socket.lever.rotation.z - leverTarget) < 0.035 && Math.abs(socket.hingePivot.rotation.x - (opening ? -0.72 : 0)) < 0.035) {
        leverAnimating = false;
        if (current === "socket-opening") propsRef.current.onAnimationComplete("cpu-placement");
        if (current === "socket-closing") propsRef.current.onAnimationComplete("cpu-installed");
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate(0);

    return () => {
      window.cancelAnimationFrame(animationFrame); observer.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => { if (material instanceof THREE.MeshStandardMaterial && material.map) material.map.dispose(); material.dispose(); });
        }
      });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [motherboardId]);


  return <div className="pc-workbench" ref={hostRef} data-error=""/>;
}
