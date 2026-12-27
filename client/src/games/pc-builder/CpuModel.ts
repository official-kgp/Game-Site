import * as THREE from "three";
import type { CpuProduct } from "./hardwareCatalog";

export function createCpu(product: CpuProduct) {
  const root = new THREE.Group();
  const substrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.095, 0.78),
    new THREE.MeshStandardMaterial({ color: "#26343a", roughness: 0.62, metalness: 0.25 }),
  );
  substrate.castShadow = true; root.add(substrate);

  const ihs = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.045, 0.68),
    new THREE.MeshStandardMaterial({ color: product.baseColor, roughness: 0.28, metalness: 0.82 }),
  );
  ihs.position.y = 0.068; ihs.castShadow = true; root.add(ihs);

  const bevel = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.012, 0.64),
    new THREE.MeshStandardMaterial({ color: "#e0e3e4", roughness: 0.24, metalness: 0.85 }),
  );
  bevel.position.y = 0.094; root.add(bevel);

  // Subtle etched product marking; no copied manufacturer logo artwork.
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#252a2d"; ctx.font = "bold 35px Arial"; ctx.textAlign = "center";
    ctx.fillText("INTEL CORE ULTRA", 256, 104);
    ctx.font = "bold 31px Arial"; ctx.fillText(product.name.replace("Core ", ""), 256, 153);
    ctx.font = "20px Arial"; ctx.fillText("LGA1851", 256, 195);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const marking = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.285), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  marking.rotation.x = -Math.PI / 2;
  marking.position.y = 0.102;
  root.add(marking);

  // Orientation marker on the package corner.
  const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.055, 3), new THREE.MeshStandardMaterial({ color: "#c88b4b" }));
  triangle.rotation.x = Math.PI / 2; triangle.position.set(-0.285, 0.105, 0.285); root.add(triangle);
  root.userData.kind = "cpu";
  return root;
}
