import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createCpu } from "./CpuModel";
import { createMotherboard } from "./MotherboardModel";
import { createCpuSocket } from "./CpuSocket";
import { cpuDropPosition, createPointerRaycaster } from "./PcInteraction";
import { getCpu, getMotherboard, type CpuId, type MotherboardId } from "./hardwareCatalog";

export type AssemblyPhase = "board-selected" | "cpu-selected" | "socket-opening" | "cpu-placement" | "cpu-placed-open" | "socket-closing" | "cpu-installed";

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
      cpu.position.set(-1.9, 0.48, 0.4);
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
        cpu.position.y = 0.49;
      }
    };
    const pointerUp = () => {
      if (!dragging || !cpu) return;
      dragging = false; controls.enabled = true;
      const target = new THREE.Vector3(-0.1, 0.49, 0.38);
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
      if (current !== lastPhase) {
        if (current === "socket-opening" || current === "socket-closing") leverAnimating = true;
        lastPhase = current;
      }
      const opening = current === "socket-opening" || current === "cpu-placement" || current === "cpu-placed-open";
      const leverTarget = opening ? -1.18 : 0;
      socket.lever.rotation.z = THREE.MathUtils.damp(socket.lever.rotation.z, leverTarget, 8, delta);
      socket.loadPlate.rotation.x = THREE.MathUtils.damp(socket.loadPlate.rotation.x, opening ? -0.72 : 0, 7, delta);
      const coverTarget = current === "socket-closing" || current === "cpu-installed" ? 0 : 0.92;
      const coverMaterial = socket.protectiveCover.material as THREE.MeshStandardMaterial;
      coverMaterial.opacity = THREE.MathUtils.damp(coverMaterial.opacity, coverTarget, 5, delta);
      socket.protectiveCover.visible = coverMaterial.opacity > 0.025;
      if (cpu && !dragging && current === "cpu-installed") {
        cpu.position.lerp(new THREE.Vector3(-0.1, 0.49, 0.38), 0.2);
      }
      if (leverAnimating && Math.abs(socket.lever.rotation.z - leverTarget) < 0.035) {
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

  useEffect(() => {
    // The workbench scene remains mounted; only the selected CPU mesh is replaced.
    const host = hostRef.current;
    if (!host) return;
    // CPU selection is normally made before the workbench is shown. This effect is intentionally
    // left as a no-op for phase-only renders so Three.js objects are not rebuilt during animation.
  }, [cpuId]);

  return <div className="pc-workbench" ref={hostRef} data-error=""/>;
}
