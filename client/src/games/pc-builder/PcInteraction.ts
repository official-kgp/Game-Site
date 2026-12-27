import * as THREE from "three";

export interface DragResult {
  placed: boolean;
  position: THREE.Vector3;
}

export function createPointerRaycaster(camera: THREE.Camera, canvas: HTMLCanvasElement) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const update = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };
  return { raycaster, update };
}

export function cpuDropPosition(event: PointerEvent, camera: THREE.Camera, canvas: HTMLCanvasElement) {
  const { raycaster, update } = createPointerRaycaster(camera, canvas);
  update(event);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.36);
  const position = new THREE.Vector3();
  return raycaster.ray.intersectPlane(plane, position) ? position : null;
}
