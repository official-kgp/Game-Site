import * as THREE from "three";
import type { MotherboardProduct } from "./hardwareCatalog";

function box(parent: THREE.Group, size: [number, number, number], position: [number, number, number], color: string, metalness = 0.2) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness }),
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createMotherboard(product: MotherboardProduct) {
  const root = new THREE.Group();
  const pcbShape = new THREE.Shape();
  const w = 3.25, h = 2.55, r = 0.12;
  pcbShape.moveTo(-w / 2 + r, -h / 2);
  pcbShape.lineTo(w / 2 - r, -h / 2); pcbShape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  pcbShape.lineTo(w / 2, h / 2 - r); pcbShape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  pcbShape.lineTo(-w / 2 + r, h / 2); pcbShape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  pcbShape.lineTo(-w / 2, -h / 2 + r); pcbShape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const pcb = new THREE.Mesh(new THREE.ExtrudeGeometry(pcbShape, { depth: 0.09, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.025 }), new THREE.MeshStandardMaterial({ color: product.color, roughness: 0.72, metalness: 0.12 }));
  pcb.rotation.x = -Math.PI / 2;
  pcb.position.y = 0;
  pcb.castShadow = true; pcb.receiveShadow = true; root.add(pcb);

  const boardAccent = product.accent;
  // VRM heatsinks around the CPU socket.
  box(root, [0.42, 0.18, 0.72], [-0.88, 0.15, 0.68], "#555e61", 0.65);
  box(root, [0.42, 0.18, 0.72], [0.88, 0.15, 0.68], "#555e61", 0.65);
  box(root, [0.72, 0.17, 0.3], [0.05, 0.14, 1.0], "#424c50", 0.65);
  box(root, [0.72, 0.17, 0.3], [0.05, 0.14, -1.0], "#3c464a", 0.65);
  // Four DIMM slots.
  for (let i = 0; i < 4; i++) {
    box(root, [0.075, 0.105, 0.92], [1.18 + i * 0.16, 0.115, -0.08], "#111719", 0.55);
    box(root, [0.025, 0.025, 0.84], [1.18 + i * 0.16, 0.17, -0.08], boardAccent, 0.45);
    for (const z of [-0.53, 0.37]) box(root, [0.09, 0.075, 0.055], [1.18 + i * 0.16, 0.16, z], "#d5d9d7", 0.72);
  }
  // Two M.2 connectors and mounting points. Interactive heatsinks and screws are added by PcWorkbench.
  for (const z of [-0.2, -0.48]) {
    box(root, [0.2, 0.09, 0.34], [-0.22, 0.12, z], "#111719", 0.5);
    box(root, [0.16, 0.025, 0.25], [-0.22, 0.17, z], "#c4b77f", 0.8);
    for (const x of [-0.58, 0.12]) {
      const mountingPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.025, 16),
        new THREE.MeshStandardMaterial({ color: "#b5a77b", metalness: 0.78 }),
      );
      mountingPad.position.set(x, 0.16, z);
      root.add(mountingPad);
    }
  }
  // PCIe slots and reinforcement.
  box(root, [1.78, 0.08, 0.13], [-0.02, 0.105, -0.78], "#111719", 0.55);
  box(root, [1.78, 0.025, 0.035], [-0.02, 0.15, -0.78], "#a5aeb0", 0.7);
  box(root, [1.28, 0.08, 0.11], [-0.25, 0.105, -1.02], "#111719", 0.55);
  // CPU cooler pump/fan and case-fan power headers.
  box(root, [0.16, 0.09, 0.12], [-0.42, 0.13, 0.38], "#111719", 0.5);
  box(root, [0.16, 0.09, 0.12], [1.28, 0.13, -0.35], "#111719", 0.5);
  for (let pin = 0; pin < 4; pin++) {
    box(root, [0.018, 0.025, 0.018], [-0.48 + pin * 0.04, 0.19, 0.38], "#c6b77f", 0.75);
    box(root, [0.018, 0.025, 0.018], [1.22 + pin * 0.04, 0.19, -0.35], "#c6b77f", 0.75);
  }
  // Interactive M.2 heatsink covers are created by PcWorkbench so they can be removed and reinstalled.
  // Chipset heatsink.
  box(root, [0.52, 0.13, 0.48], [1.05, 0.12, -0.94], "#465156", 0.65);
  // 24-pin ATX and CPU EPS power sockets with visible contact wells.
  box(root, [0.2, 0.2, 0.48], [1.48, 0.14, 0.92], "#101719", 0.5);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 12; col++) {
    box(root, [0.012, 0.012, 0.012], [1.405 + col * 0.013, 0.245, 0.72 + row * 0.025], "#c6b77f", 0.7);
  }
  box(root, [0.22, 0.18, 0.2], [-1.25, 0.14, 1.0], "#101719", 0.5);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    box(root, [0.025, 0.012, 0.025], [-1.32 + col * 0.045, 0.235, 0.94 + row * 0.045], "#c6b77f", 0.7);
  }
  // Rear I/O block and board power connectors.
  box(root, [0.28, 0.3, 0.82], [-1.48, 0.17, 0.72], "#687276", 0.72);
  box(root, [0.18, 0.2, 0.34], [1.48, 0.13, 0.92], "#111719", 0.5);
  // Mounting holes.
  for (const [x, z] of [[-1.48, -1.12], [1.48, -1.12], [-1.48, 1.12], [1.48, 1.12]] as const) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 20), new THREE.MeshStandardMaterial({ color: "#9da6a1", metalness: 0.7 }));
    hole.position.set(x, 0.11, z); root.add(hole);
  }
  root.userData.kind = "motherboard";
  return root;
}
