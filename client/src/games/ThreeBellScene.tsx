import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Props = { swingKey: number; finished: boolean };

export default function ThreeBellScene({ swingKey, finished }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionRef = useRef({ angle: -0.42, velocity: 0, bellImpulse: 0 });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111d32");
    scene.fog = new THREE.FogExp2("#17273a", 0.032);
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 80);
    camera.position.set(5.2, 4.1, 8.1);
    camera.lookAt(0, 2.0, 0);

    scene.add(new THREE.HemisphereLight("#dce9ff", "#4a3229", 1.45));
    const moonLight = new THREE.DirectionalLight("#c9dcff", 2.0);
    moonLight.position.set(-4, 7, -5);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    scene.add(moonLight);
    const warmLight = new THREE.PointLight("#ffbd69", 28, 8, 2);
    warmLight.position.set(0.2, 2.3, 2.4);
    scene.add(warmLight);

    const wood = new THREE.MeshStandardMaterial({ color: "#74442d", roughness: 0.78 });
    const woodLight = new THREE.MeshStandardMaterial({ color: "#a96f43", roughness: 0.66 });
    const woodDark = new THREE.MeshStandardMaterial({ color: "#382820", roughness: 0.9 });
    const ropeMaterial = new THREE.MeshStandardMaterial({ color: "#d7c08d", roughness: 0.92 });
    const gold = new THREE.MeshStandardMaterial({ color: "#c58c3d", metalness: 0.78, roughness: 0.23 });
    const goldBright = new THREE.MeshStandardMaterial({ color: "#f0c979", metalness: 0.72, roughness: 0.2 });
    const snowMaterial = new THREE.MeshStandardMaterial({ color: "#e9f0f3", roughness: 0.96 });

    const addBox = (parent: THREE.Object3D, size: [number, number, number], position: [number, number, number], material: THREE.Material, rotation: [number, number, number] = [0, 0, 0]) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const addCylinder = (parent: THREE.Object3D, radiusTop: number, radiusBottom: number, height: number, position: [number, number, number], material: THREE.Material, radialSegments = 16) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // Snow-covered courtyard and layered mountains.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), snowMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);
    const mountainMat = new THREE.MeshStandardMaterial({ color: "#26384c", roughness: 1 });
    for (let i = 0; i < 7; i++) {
      const mountain = new THREE.Mesh(new THREE.ConeGeometry(1.25 + (i % 3) * 0.55, 2.8 + (i % 2) * 1.2, 5), mountainMat);
      mountain.position.set((i - 3) * 2.1, 0.9, -5.5 - (i % 2) * 1.2);
      mountain.rotation.y = i * 0.41;
      scene.add(mountain);
    }
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 32, 24),
      new THREE.MeshBasicMaterial({ color: "#f8e8c8" })
    );
    moon.position.set(3.1, 5.5, -6);
    scene.add(moon);
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 24, 18),
      new THREE.MeshBasicMaterial({ color: "#f5dfb2", transparent: true, opacity: 0.09 })
    );
    moonHalo.position.copy(moon.position);
    scene.add(moonHalo);

    // Four-post bell pavilion, viewed from an oblique front corner.
    const tower = new THREE.Group();
    scene.add(tower);
    for (const x of [-1.65, 1.65]) {
      for (const z of [-1.0, 1.0]) addBox(tower, [0.2, 3.05, 0.2], [x, 1.52, z], woodLight);
    }
    addBox(tower, [3.85, 0.25, 0.28], [0, 2.97, 1.0], wood);
    addBox(tower, [3.85, 0.22, 0.25], [0, 2.97, -1.0], woodDark);
    addBox(tower, [3.65, 0.22, 0.22], [0, 0.72, 1.0], wood);
    addBox(tower, [3.65, 0.22, 0.22], [0, 0.72, -1.0], woodDark);
    addBox(tower, [3.95, 0.28, 2.55], [0, 0.4, 0], woodLight);
    addBox(tower, [4.0, 0.12, 2.65], [0, 0.57, 0], woodDark);

    // Two roof planes create a clearly readable gabled roof.
    addBox(tower, [4.5, 0.19, 1.62], [0, 3.55, 0.52], woodDark, [-0.37, 0, 0]);
    addBox(tower, [4.5, 0.19, 1.62], [0, 3.55, -0.52], wood, [0.37, 0, 0]);
    addBox(tower, [4.75, 0.16, 0.18], [0, 3.94, 0], gold);
    addBox(tower, [4.25, 0.1, 0.12], [0, 3.38, 1.25], woodLight);
    addBox(tower, [4.25, 0.1, 0.12], [0, 3.38, -1.25], woodLight);

    // The bell is a lathed 3D metal body rather than a flat CSS silhouette.
    const bellAssembly = new THREE.Group();
    bellAssembly.position.set(0, 1.9, -0.12);
    tower.add(bellAssembly);
    addCylinder(bellAssembly, 0.12, 0.12, 0.64, [0, 1.16, 0], ropeMaterial, 12);
    const profile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.66, 0.09),
      new THREE.Vector2(0.62, 0.23),
      new THREE.Vector2(0.49, 0.68),
      new THREE.Vector2(0.4, 1.1),
      new THREE.Vector2(0.32, 1.25),
      new THREE.Vector2(0.2, 1.34),
      new THREE.Vector2(0.0, 1.36),
    ];
    const bellBody = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), gold);
    bellBody.castShadow = true;
    bellBody.receiveShadow = true;
    bellAssembly.add(bellBody);
    const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 12, 64), goldBright);
    bellRim.rotation.x = Math.PI / 2;
    bellRim.position.y = 0.07;
    bellAssembly.add(bellRim);
    const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.028, 10, 64), goldBright);
    shoulder.rotation.x = Math.PI / 2;
    shoulder.position.y = 1.03;
    bellAssembly.add(shoulder);
    const clapper = addCylinder(bellAssembly, 0.09, 0.13, 0.36, [0, -0.13, 0], woodDark, 14);

    // Shumoku: a horizontal timber suspended by two visible ropes.
    // It swings as a damped pendulum from its upper suspension point.
    const strikerPivot = new THREE.Group();
    strikerPivot.position.set(-1.12, 3.0, 0.86);
    strikerPivot.rotation.x = motionRef.current.angle;
    tower.add(strikerPivot);
    for (const x of [-0.62, 0.62]) {
      const rope = addCylinder(strikerPivot, 0.018, 0.018, 1.02, [x, -0.49, 0], ropeMaterial, 8);
      rope.castShadow = false;
    }
    const striker = addCylinder(strikerPivot, 0.14, 0.14, 1.72, [0, -1.02, 0], woodLight, 20);
    striker.rotation.z = Math.PI / 2;
    const strikerEndA = addCylinder(strikerPivot, 0.17, 0.17, 0.12, [-0.86, -1.02, 0], woodDark, 16);
    const strikerEndB = addCylinder(strikerPivot, 0.17, 0.17, 0.12, [0.86, -1.02, 0], woodDark, 16);
    strikerEndA.rotation.z = Math.PI / 2;
    strikerEndB.rotation.z = Math.PI / 2;

    // Warm lanterns add a second color temperature to the snow scene.
    for (const x of [-2.25, 2.25]) {
      const lantern = new THREE.Group();
      lantern.position.set(x, 0.94, 1.5);
      tower.add(lantern);
      addCylinder(lantern, 0.19, 0.19, 0.07, [0, 0.35, 0], woodDark);
      addCylinder(lantern, 0.13, 0.13, 0.46, [0, 0.08, 0], goldBright, 6);
      addCylinder(lantern, 0.19, 0.19, 0.07, [0, -0.18, 0], woodDark);
      const glow = new THREE.PointLight("#ffb65d", 8, 4, 2);
      glow.position.set(0, 0.08, 0.22);
      lantern.add(glow);
    }

    // Snow particles are updated in the render loop to keep the scene alive.
    const snowCount = 520;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 18;
      snowPositions[i * 3 + 1] = Math.random() * 9;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowPoints = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ color: "#f3f7ff", size: 0.035, transparent: true, opacity: 0.82 }));
    scene.add(snowPoints);

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let previousTime = 0;
    let frame = 0;
    let alive = true;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = (time: number) => {
      if (!alive) return;
      const dt = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.035);
      previousTime = time;
      if (!reducedMotion) {
        const motion = motionRef.current;
        const restoring = -7.8 * Math.sin(motion.angle);
        const damping = -1.45 * motion.velocity;
        motion.velocity += (restoring + damping) * dt;
        motion.angle += motion.velocity * dt;
        motion.angle = THREE.MathUtils.clamp(motion.angle, -0.82, 0.82);
        strikerPivot.rotation.x = motion.angle;

        motion.bellImpulse *= Math.exp(-5.8 * dt);
        bellAssembly.rotation.z = Math.sin(time * 0.028) * motion.bellImpulse;
        clapper.rotation.z = Math.sin(time * 0.04) * motion.bellImpulse * 1.7;

        const positions = snowGeometry.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          const yIndex = i * 3 + 1;
          positions[yIndex] -= dt * (0.42 + (i % 7) * 0.07);
          positions[i * 3] += Math.sin(time * 0.0005 + i) * dt * 0.08;
          if (positions[yIndex] < -0.2) {
            positions[yIndex] = 8 + Math.random() * 2;
            positions[i * 3] = (Math.random() - 0.5) * 18;
          }
        }
        snowGeometry.attributes.position.needsUpdate = true;
      }
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);

    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach(item => item.dispose());
          else material.dispose();
        }
      });
    };
  }, []);

  useEffect(() => {
    if (swingKey > 0) {
      motionRef.current.velocity += 3.15;
      motionRef.current.bellImpulse = Math.min(0.22, motionRef.current.bellImpulse + 0.14);
    }
  }, [swingKey]);

  return (
    <div className="bell3d-stage">
      <canvas ref={canvasRef} aria-label="雪が降る夜の鐘楼と金色の梵鐘を斜め方向から見た3Dシーン" />
      {failed && <div className="bell3d-fallback">3D表示を開始できませんでした。WebGLに対応したブラウザでお試しください。</div>}
      <div className="bell3d-vignette" />
      {finished && <div className="bell3d-celebration" role="status" aria-live="polite">
        <span>THE LAST RING · NEW BEGINNING</span>
        <strong>2027回達成！</strong>
        <small>願いを込めた鐘の音が、新しい一年へ。</small>
      </div>}
    </div>
  );
}
