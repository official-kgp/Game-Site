import * as THREE from "three";

export interface CpuSocketParts {
  group: THREE.Group;
  lever: THREE.Group;
  hingePivot: THREE.Group;
  loadPlate: THREE.Group;
  protectiveCover: THREE.Mesh;
  hitTarget: THREE.Mesh;
}

export function createCpuSocket(): CpuSocketParts {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#171d20", roughness: 0.42, metalness: 0.7 });
  const steel = new THREE.MeshStandardMaterial({ color: "#aeb8bb", roughness: 0.3, metalness: 0.86 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 1.02), dark);
  base.position.y = 0.18; group.add(base);

  const contactBed = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 0.78), new THREE.MeshStandardMaterial({ color: "#b5a77b", roughness: 0.4, metalness: 0.72 }));
  contactBed.position.y = 0.26; group.add(contactBed);
  // Simplified LGA contact field: a dense, regular array visible when the load plate opens.
  const pinMaterial = new THREE.MeshStandardMaterial({ color: "#d8c58b", metalness: 0.86, roughness: 0.24 });
  const pins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), pinMaterial, 18 * 18);
  const pinTransform = new THREE.Object3D();
  let pinIndex = 0;
  for (let row = 0; row < 18; row++) for (let col = 0; col < 18; col++) {
    pinTransform.position.set(-0.34 + col * 0.04, 0.286, -0.34 + row * 0.04);
    pinTransform.rotation.x = Math.PI / 2;
    pinTransform.updateMatrix();
    pins.setMatrixAt(pinIndex++, pinTransform.matrix);
  }
  group.add(pins);

  // The hinge sits on the far edge of the socket. The plate is offset from
  // this pivot so it swings up around its edge instead of rotating in place.
  const hingePivot = new THREE.Group();
  hingePivot.position.set(0, 0.3, -0.48);
  const plate = new THREE.Group();
  plate.position.z = 0.48;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.96), steel);
  plate.add(rim);
  const window = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.014, 0.78), new THREE.MeshStandardMaterial({ color: "#343c40", metalness: 0.72, roughness: 0.32 }));
  window.position.y = 0.034; plate.add(window);
  hingePivot.add(plate);
  group.add(hingePivot);

  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.025, 0.92), new THREE.MeshStandardMaterial({ color: "#d7dddc", transparent: true, opacity: 0.92, roughness: 0.3, metalness: 0.15 }));
  cover.position.set(0, 0.08, 0);
  plate.add(cover);

  const lever = new THREE.Group();
  lever.position.set(0.52, 0.31, 0.02);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 12), steel);
  rod.rotation.z = Math.PI / 2; rod.position.x = -0.3; lever.add(rod);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.12), new THREE.MeshStandardMaterial({ color: "#d3d8d8", metalness: 0.82, roughness: 0.25 }));
  handle.position.set(-0.68, 0.03, 0); lever.add(handle);
  const hitTarget = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hitTarget.position.set(-0.32, 0.04, 0); hitTarget.userData.kind = "socket-lever"; lever.add(hitTarget);
  group.add(lever);

  plate.userData.kind = "load-plate";
  cover.userData.kind = "protective-cover";
  return { group, lever, hingePivot, loadPlate: plate, protectiveCover: cover, hitTarget };
}
