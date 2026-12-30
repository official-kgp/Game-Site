import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

type Props = {
  strikeTriggerRef: MutableRefObject<(() => void) | null>;
  prepareAudioRef: MutableRefObject<(() => void) | null>;
  soundEnabledRef: MutableRefObject<boolean>;
  finished: boolean;
};

type RingWave = {
  mesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  age: number;
  maxAge: number;
};

type StrikeSpark = {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
};

export default function ThreeBellScene({ strikeTriggerRef, prepareAudioRef, soundEnabledRef, finished }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const triggerRef = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create the audio context on the first user gesture to satisfy browser audio policies.
    let audioContext: AudioContext | null = null;
    let lowAudioData: ArrayBuffer | null = null;
    let highAudioData: ArrayBuffer | null = null;
    let lowBuffer: AudioBuffer | null = null;
    let highBuffer: AudioBuffer | null = null;
    let decodingAudio = false;
    let audioDecodeFailed = false;
    let lastImpactAt = Number.NEGATIVE_INFINITY;
    let nextTone: "low" | "high" = "low";
    // Keep only the most recent impact while audio is loading or the context is suspended.
    let pendingTone: "low" | "high" | null = null;
    const activeSources = new Set<AudioBufferSourceNode>();
    const activeGains = new Set<GainNode>();
    let currentSource: AudioBufferSourceNode | null = null;
    let currentGain: GainNode | null = null;
    let audioDisposed = false;

    const closeAudioContext = () => {
      const context = audioContext;
      if (context) void context.close();
    };

    const playToneImmediately = (tone: "low" | "high") => {
      const context = audioContext;
      const buffer = tone === "low" ? lowBuffer : highBuffer;
      if (!context || !buffer || context.state !== "running") {
        pendingTone = tone;
        return;
      }

      const now = context.currentTime;
      // Cut off the previous bell sound with a very short fade so rapid impacts
      // stay aligned with the animation without producing a hard audio click.
      if (currentSource && currentGain) {
        const previousSource = currentSource;
        const previousGain = currentGain;
        previousGain.gain.cancelScheduledValues(now);
        previousGain.gain.setValueAtTime(previousGain.gain.value, now);
        previousGain.gain.linearRampToValueAtTime(0, now + 0.008);
        try { previousSource.stop(now + 0.012); } catch { /* source may already have ended */ }
      }

      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(1, now);
      source.connect(gain);
      gain.connect(context.destination);
      activeSources.add(source);
      activeGains.add(gain);
      currentSource = source;
      currentGain = gain;
      source.onended = () => {
        activeSources.delete(source);
        activeGains.delete(gain);
        source.disconnect();
        gain.disconnect();
        if (currentSource === source) currentSource = null;
        if (currentGain === gain) currentGain = null;
      };
      source.start(now);
      pendingTone = null;
    };

    const flushPendingTone = () => {
      if (!soundEnabledRef.current) {
        pendingTone = null;
      } else if (pendingTone && audioContext?.state === "running" && lowBuffer && highBuffer) {
        playToneImmediately(pendingTone);
      }
    };

    const decodeAudio = () => {
      const context = audioContext;
      if (!context || !lowAudioData || !highAudioData || lowBuffer && highBuffer || decodingAudio || audioDecodeFailed) return;

      decodingAudio = true;
      void Promise.all([
        context.decodeAudioData(lowAudioData.slice(0)),
        context.decodeAudioData(highAudioData.slice(0)),
      ]).then(([low, high]) => {
        if (audioDisposed || context !== audioContext) return;
        lowBuffer = low;
        highBuffer = high;
        flushPendingTone();
      }).catch(error => {
        audioDecodeFailed = true;
        pendingTone = null;
        console.warn("[bell-audio] failed to decode bell sounds", error);
      }).finally(() => {
        decodingAudio = false;
      });
    };

    const prepareAudio = () => {
      if (audioDisposed) return;
      try {
        audioContext ??= new AudioContext({ latencyHint: "interactive" });
      } catch (error) {
        console.warn("[bell-audio] failed to initialize audio", error);
        return;
      }

      decodeAudio();
      if (audioContext.state !== "running") {
        void audioContext.resume().then(flushPendingTone).catch(error => {
          console.warn("[bell-audio] failed to resume audio", error);
        });
      } else {
        flushPendingTone();
      }
    };
    prepareAudioRef.current = prepareAudio;

    const playImpactSound = () => {
      const now = performance.now();
      // A pause starts a fresh sequence with the low bell every time.
      if (now - lastImpactAt > 1200) nextTone = "low";
      lastImpactAt = now;
      const tone = nextTone;
      nextTone = tone === "low" ? "high" : "low";
      if (soundEnabledRef.current) playToneImmediately(tone);
      else pendingTone = null;
    };

    void Promise.all([
      fetch("/asset/Bonsho(Low).mp3").then(response => {
        if (!response.ok) throw new Error("low bell audio unavailable");
        return response.arrayBuffer();
      }),
      fetch("/asset/Bonsho(High).mp3").then(response => {
        if (!response.ok) throw new Error("high bell audio unavailable");
        return response.arrayBuffer();
      }),
    ]).then(([low, high]) => {
      if (audioDisposed) return;
      lowAudioData = low;
      highAudioData = high;
      decodeAudio();
    }).catch(error => {
      console.warn("[bell-audio] failed to load bell sounds", error);
      pendingTone = null;
    });

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      prepareAudioRef.current = null;
      audioDisposed = true;
      pendingTone = null;
      closeAudioContext();
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0e1a2b");
    scene.fog = new THREE.FogExp2("#142438", 0.03);

    // Oblique 3/4 view framing BOTH the bell pavilion and the full left-side shumoku mechanism.
    const baseCamPos = new THREE.Vector3(2.85, 2.9, 8.7);
    const lookTarget = new THREE.Vector3(-0.65, 1.92, 0);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    camera.position.copy(baseCamPos);
    camera.lookAt(lookTarget);

    // Lighting: cool moonlight vs warm lantern / strike glow.
    scene.add(new THREE.HemisphereLight("#cfe0ff", "#3e2d24", 1.35));
    const moonLight = new THREE.DirectionalLight("#c9dcff", 2.1);
    moonLight.position.set(-4, 8, -4);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -5;
    moonLight.shadow.camera.right = 5;
    moonLight.shadow.camera.top = 5;
    moonLight.shadow.camera.bottom = -2;
    scene.add(moonLight);

    const frontFill = new THREE.DirectionalLight("#ffe6c4", 0.65);
    frontFill.position.set(4, 3, 6);
    scene.add(frontFill);

    const bellKeyLight = new THREE.PointLight("#ffc478", 22, 7.5, 2);
    bellKeyLight.position.set(-0.2, 2.2, 2.4);
    scene.add(bellKeyLight);

    const strikeFlash = new THREE.PointLight("#ffdf94", 0, 5.5, 2);
    scene.add(strikeFlash);

    // Materials
    const wood = new THREE.MeshStandardMaterial({ color: "#683e2a", roughness: 0.8 });
    const woodLight = new THREE.MeshStandardMaterial({ color: "#9c673f", roughness: 0.7 });
    const woodDark = new THREE.MeshStandardMaterial({ color: "#32221c", roughness: 0.9 });
    const stone = new THREE.MeshStandardMaterial({ color: "#5e6873", roughness: 0.95 });
    const ropeMaterial = new THREE.MeshStandardMaterial({ color: "#d8c18e", roughness: 0.94 });
    const bronze = new THREE.MeshStandardMaterial({ color: "#9e733b", metalness: 0.8, roughness: 0.28 });
    const goldBright = new THREE.MeshStandardMaterial({ color: "#e6c072", metalness: 0.76, roughness: 0.22 });
    const snowMaterial = new THREE.MeshStandardMaterial({ color: "#e6eef3", roughness: 0.96 });
    const roofTile = new THREE.MeshStandardMaterial({ color: "#2b323b", roughness: 0.78, metalness: 0.12 });

    const addBox = (
      parent: THREE.Object3D,
      size: [number, number, number],
      position: [number, number, number],
      material: THREE.Material,
      rotation: [number, number, number] = [0, 0, 0]
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    const addCylinder = (
      parent: THREE.Object3D,
      radiusTop: number,
      radiusBottom: number,
      height: number,
      position: [number, number, number],
      material: THREE.Material,
      radialSegments = 16
    ) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // Snow courtyard & distant mountains
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), snowMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    const mountainMat = new THREE.MeshStandardMaterial({ color: "#1d2d40", roughness: 1 });
    for (let i = 0; i < 8; i++) {
      const mountain = new THREE.Mesh(new THREE.ConeGeometry(1.6 + (i % 3) * 0.7, 3.2 + (i % 2) * 1.4, 5), mountainMat);
      mountain.position.set((i - 3.5) * 2.6, 1.1, -7.2 - (i % 2) * 1.6);
      mountain.rotation.y = i * 0.52;
      scene.add(mountain);
    }

    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshBasicMaterial({ color: "#f9ebd0" }));
    moon.position.set(3.2, 5.4, -7.5);
    scene.add(moon);
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 24, 18),
      new THREE.MeshBasicMaterial({ color: "#f4dca8", transparent: true, opacity: 0.1 })
    );
    moonHalo.position.copy(moon.position);
    scene.add(moonHalo);

    // Bell Pavilion (鐘楼)
    const tower = new THREE.Group();
    scene.add(tower);

    // Stepped stone plinth (基壇)
    addBox(tower, [4.6, 0.24, 3.4], [0, 0.12, 0], stone);
    addBox(tower, [4.1, 0.22, 2.9], [0, 0.35, 0], stone);
    addBox(tower, [3.85, 0.14, 2.65], [0, 0.53, 0], woodDark);

    // Corner posts + stone bases
    const postPositions: Array<[number, number]> = [
      [-1.55, -1.0],
      [1.55, -1.0],
      [-1.55, 1.0],
      [1.55, 1.0],
    ];
    for (const [x, z] of postPositions) {
      addCylinder(tower, 0.16, 0.18, 0.1, [x, 0.65, z], stone, 12);
      addCylinder(tower, 0.115, 0.125, 2.48, [x, 1.88, z], woodLight, 14);
      // Dark collar bands
      addCylinder(tower, 0.132, 0.132, 0.12, [x, 0.85, z], woodDark, 14);
      addCylinder(tower, 0.132, 0.132, 0.12, [x, 2.92, z], woodDark, 14);
    }

    // Perimeter tie beams (貫 & 桁)
    addBox(tower, [3.55, 0.2, 0.22], [0, 3.04, 1.0], wood);
    addBox(tower, [3.55, 0.2, 0.22], [0, 3.04, -1.0], wood);
    addBox(tower, [0.22, 0.2, 2.35], [-1.55, 3.04, 0], wood);
    addBox(tower, [0.22, 0.2, 2.35], [1.55, 3.04, 0], wood);

    // Lower rails (back and sides, left open slightly for striker)
    addBox(tower, [3.3, 0.14, 0.14], [0, 0.96, -1.0], wood);
    addBox(tower, [0.14, 0.14, 2.1], [1.55, 0.96, 0], wood);

    // Central crossbeam supporting the bell
    addBox(tower, [0.26, 0.26, 2.3], [0, 3.16, 0], woodDark);
    addBox(tower, [3.4, 0.22, 0.22], [0, 3.16, 0], woodDark);

    // Left cantilever timber frame supporting the two shumoku suspension ropes (撞木吊り梁)
    const ANCHOR_Y = 3.08;
    const ANCHOR_REAR_X = -2.72;
    const ANCHOR_FRONT_X = -1.62;
    const ROPE_LENGTH = 1.18;
    const STRIKER_HALF_LEN = 0.96;

    // Extend overhead beam out to the left so both ropes hang from solid wood
    addBox(tower, [1.85, 0.18, 0.2], [-2.18, ANCHOR_Y + 0.08, 0], wood);
    // Side brace framing into front/back left columns
    addBox(tower, [0.16, 0.16, 2.24], [-2.18, ANCHOR_Y + 0.08, 0], woodDark);
    addBox(tower, [0.14, 0.14, 0.14], [-2.62, ANCHOR_Y + 0.08, 0], goldBright);
    addBox(tower, [0.14, 0.14, 0.14], [-1.52, ANCHOR_Y + 0.08, 0], goldBright);
    // Outer left portal posts flanking the striker (z = ±0.62) so the log swings cleanly between them!
    for (const pz of [-0.62, 0.62]) {
      addCylinder(tower, 0.08, 0.09, 2.52, [-2.98, 1.82, pz], wood, 12);
      addCylinder(tower, 0.13, 0.15, 0.12, [-2.98, 0.06, pz], stone, 12);
      // Top tie running along X back to tower corner post line
      addBox(tower, [1.55, 0.14, 0.14], [-2.26, ANCHOR_Y + 0.08, pz], woodDark);
    }
    // Cross-lintel joining the flanking outer posts overhead
    addBox(tower, [0.16, 0.16, 1.48], [-2.98, ANCHOR_Y + 0.08, 0], woodDark);
    // Overhead diagonal knee braces flanking the striker path
    for (const pz of [-0.62, 0.62]) {
      addBox(tower, [0.58, 0.1, 0.1], [-2.74, 2.86, pz], woodDark, [0, 0, 0.62]);
    }

    // Gabled roof (切妻屋根) with snow dusting & brass ridge caps
    addBox(tower, [4.65, 0.18, 1.72], [0, 3.64, 0.64], roofTile, [0.42, 0, 0]);
    addBox(tower, [4.65, 0.18, 1.72], [0, 3.64, -0.64], roofTile, [-0.42, 0, 0]);
    // Thin snow layer on roof slopes
    addBox(tower, [4.62, 0.06, 1.56], [0, 3.74, 0.66], snowMaterial, [0.42, 0, 0]);
    addBox(tower, [4.62, 0.06, 1.56], [0, 3.74, -0.66], snowMaterial, [-0.42, 0, 0]);
    // Ridge beam and brass end caps (棟・鬼瓦)
    addBox(tower, [4.9, 0.18, 0.22], [0, 4.08, 0], woodDark);
    addBox(tower, [4.95, 0.06, 0.16], [0, 4.2, 0], snowMaterial);
    addBox(tower, [0.14, 0.28, 0.3], [-2.44, 4.11, 0], goldBright);
    addBox(tower, [0.14, 0.28, 0.3], [2.44, 4.11, 0], goldBright);
    // Fascia bargeboards
    addBox(tower, [4.68, 0.09, 0.08], [0, 3.28, 1.38], woodLight);
    addBox(tower, [4.68, 0.09, 0.08], [0, 3.28, -1.38], woodLight);

    // Bell assembly (梵鐘) — pivot sits at the top suspension beam so recoil is physical!
    const BELL_PIVOT_Y = 3.16;
    const bellPivot = new THREE.Group();
    bellPivot.position.set(0, BELL_PIVOT_Y, 0);
    tower.add(bellPivot);

    // Hanging bracket (竜頭 & 吊り金具)
    addCylinder(bellPivot, 0.08, 0.08, 0.36, [0, -0.18, 0], bronze, 12);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 24), goldBright);
    shackle.position.y = -0.34;
    bellPivot.add(shackle);

    // Bell body lathed relative to bell bottom at y_local = -1.52 (world y = 1.64)
    const bellLocalBottom = -1.52;
    const profile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.55, 0.0),
      new THREE.Vector2(0.65, 0.08),
      new THREE.Vector2(0.62, 0.24),
      new THREE.Vector2(0.52, 0.62),
      new THREE.Vector2(0.43, 0.96),
      new THREE.Vector2(0.35, 1.12),
      new THREE.Vector2(0.22, 1.22),
      new THREE.Vector2(0.0, 1.25),
    ];
    const bellBody = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), bronze);
    bellBody.position.y = bellLocalBottom;
    bellBody.castShadow = true;
    bellBody.receiveShadow = true;
    bellPivot.add(bellBody);

    // Decorative bands (駒の爪・乳の間・帯)
    const bandHeights: Array<[number, number, number]> = [
      [0.06, 0.625, 0.042],
      [0.32, 0.59, 0.022],
      [0.64, 0.51, 0.02],
      [0.98, 0.425, 0.024],
    ];
    for (const [bh, radius, tube] of bandHeights) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 64), goldBright);
      band.rotation.x = Math.PI / 2;
      band.position.y = bellLocalBottom + bh;
      bellPivot.add(band);
    }

    // Calculate exact contact angle θ_hit so striker right face touches the 撞座 flush (zero clipping!)
    const restCenterX = (ANCHOR_REAR_X + ANCHOR_FRONT_X) * 0.5; // -2.17
    const strikeWorldX = -0.635;
    const contactCenterX = strikeWorldX - STRIKER_HALF_LEN; // -1.595
    const gapToBoss = contactCenterX - restCenterX; // +0.575
    const THETA_HIT = Math.asin(THREE.MathUtils.clamp(gapToBoss / ROPE_LENGTH, 0.1, 0.72));
    const THETA_REST = -0.05;
    const THETA_BACK = -0.52;
    const STRIKE_WORLD_Y = ANCHOR_Y - ROPE_LENGTH * Math.cos(THETA_HIT);
    strikeFlash.position.set(strikeWorldX, STRIKE_WORLD_Y, 0);

    // Striking boss (撞座) aligned to the millimeter with STRIKE_WORLD_Y on -X (hit side) and +X (symmetric)
    const strikeLocalY = STRIKE_WORLD_Y - BELL_PIVOT_Y;
    for (const side of [-1, 1]) {
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.05, 18), goldBright);
      boss.rotation.z = Math.PI / 2;
      boss.position.set(side * 0.59, strikeLocalY, 0);
      bellPivot.add(boss);
    }

    // ------------------------------------------------------------------
    // True 4-bar parallel-linkage Shumoku (撞木) suspended along the X axis
    // ------------------------------------------------------------------
    const ropeRearPivot = new THREE.Group();
    ropeRearPivot.position.set(ANCHOR_REAR_X, ANCHOR_Y, 0);
    tower.add(ropeRearPivot);
    const ropeRearMesh = addCylinder(ropeRearPivot, 0.022, 0.022, ROPE_LENGTH, [0, -ROPE_LENGTH * 0.5, 0], ropeMaterial, 8);
    ropeRearMesh.castShadow = false;

    const ropeFrontPivot = new THREE.Group();
    ropeFrontPivot.position.set(ANCHOR_FRONT_X, ANCHOR_Y, 0);
    tower.add(ropeFrontPivot);
    const ropeFrontMesh = addCylinder(ropeFrontPivot, 0.022, 0.022, ROPE_LENGTH, [0, -ROPE_LENGTH * 0.5, 0], ropeMaterial, 8);
    ropeFrontMesh.castShadow = false;

    // Striker log translates along the rope arc and stays nearly horizontal (authentic 撞木 motion!)
    const strikerBody = new THREE.Group();
    tower.add(strikerBody);

    const logMain = addCylinder(strikerBody, 0.125, 0.125, STRIKER_HALF_LEN * 2, [0, 0, 0], woodLight, 20);
    logMain.rotation.z = Math.PI / 2;

    // Iron/dark wood end caps + striking face
    const capRear = addCylinder(strikerBody, 0.15, 0.15, 0.1, [-STRIKER_HALF_LEN + 0.04, 0, 0], woodDark, 18);
    capRear.rotation.z = Math.PI / 2;
    const capFront = addCylinder(strikerBody, 0.145, 0.145, 0.09, [STRIKER_HALF_LEN - 0.04, 0, 0], woodDark, 18);
    capFront.rotation.z = Math.PI / 2;
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), bronze);
    capRing.rotation.y = Math.PI / 2;
    capRing.position.set(STRIKER_HALF_LEN - 0.09, 0, 0);
    strikerBody.add(capRing);

    // Rope collars wrapped around the timber where suspension ropes tie in
    for (const offset of [-0.55, 0.55]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.026, 8, 20), ropeMaterial);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(offset, 0, 0);
      strikerBody.add(collar);
    }

    // Trailing draw rope (撞綱) hanging from the rear end of the striker
    const drawRopePivot = new THREE.Group();
    drawRopePivot.position.set(-STRIKER_HALF_LEN + 0.06, -0.06, 0);
    strikerBody.add(drawRopePivot);
    const drawRope = addCylinder(drawRopePivot, 0.018, 0.018, 0.72, [0, -0.36, 0], ropeMaterial, 8);
    drawRope.castShadow = false;
    const drawKnot = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), ropeMaterial);
    drawKnot.position.set(0, -0.72, 0);
    drawRopePivot.add(drawKnot);

    // Warm stone lanterns flanking the pavilion
    for (const [lx, lz] of [[-2.45, 1.55], [2.25, 1.55]] as Array<[number, number]>) {
      const lantern = new THREE.Group();
      lantern.position.set(lx, 0, lz);
      tower.add(lantern);
      addCylinder(lantern, 0.14, 0.18, 0.62, [0, 0.31, 0], stone, 8);
      addCylinder(lantern, 0.22, 0.22, 0.07, [0, 0.66, 0], woodDark, 6);
      const lanternGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.34, 6),
        new THREE.MeshBasicMaterial({ color: "#ffe19e" })
      );
      lanternGlow.position.set(0, 0.86, 0);
      lantern.add(lanternGlow);
      addCylinder(lantern, 0.24, 0.18, 0.12, [0, 1.09, 0], woodDark, 6);
      const glow = new THREE.PointLight("#ffbe68", 7.5, 4.5, 2);
      glow.position.set(0, 0.86, 0.2);
      lantern.add(glow);
    }

    // Impact ring waves & brass spark pool
    const waves: RingWave[] = [];
    const sparks: StrikeSpark[] = [];
    const waveGroup = new THREE.Group();
    scene.add(waveGroup);

    const spawnStrikeEffect = () => {
      playImpactSound();
      strikeFlash.intensity = 28;
      // Expanding golden acoustic wave around the strike point
      const waveGeo = new THREE.TorusGeometry(0.16, 0.022, 10, 48);
      const waveMat = new THREE.MeshBasicMaterial({ color: "#ffe29e", transparent: true, opacity: 0.9 });
      const waveMesh = new THREE.Mesh(waveGeo, waveMat);
      waveMesh.position.set(strikeWorldX - 0.02, STRIKE_WORLD_Y, 0);
      waveMesh.rotation.y = Math.PI / 2;
      waveGroup.add(waveMesh);
      waves.push({ mesh: waveMesh, age: 0, maxAge: 0.95 });

      // Small subtle spark flecks
      for (let i = 0; i < 8; i++) {
        const sparkGeo = new THREE.SphereGeometry(0.024, 6, 6);
        const sparkMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? "#ffe5a8" : "#ffbe64", transparent: true, opacity: 0.95 });
        const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
        sparkMesh.position.set(strikeWorldX - 0.03, STRIKE_WORLD_Y, (Math.random() - 0.5) * 0.12);
        const angle = (Math.random() - 0.5) * 1.9;
        const speed = 1.2 + Math.random() * 1.6;
        waveGroup.add(sparkMesh);
        sparks.push({
          mesh: sparkMesh,
          vel: new THREE.Vector3(-Math.abs(Math.cos(angle)) * speed * 0.65, Math.sin(angle) * speed * 0.9 + 0.4, (Math.random() - 0.5) * 1.4),
          age: 0,
          maxAge: 0.45 + Math.random() * 0.2,
        });
      }
    };

    // Snowfall particles
    const snowCount = 460;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 19;
      snowPositions[i * 3 + 1] = Math.random() * 9.5;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowPoints = new THREE.Points(
      snowGeometry,
      new THREE.PointsMaterial({ color: "#eff4fb", size: 0.038, transparent: true, opacity: 0.78 })
    );
    scene.add(snowPoints);

    // ------------------------------------------------------------------
    // Physics State Machine
    // ------------------------------------------------------------------
    const physics = {
      theta: THETA_REST,
      velocity: 0,
      bellAngle: 0,
      bellVel: 0,
      phase: "idle" as "idle" | "pullback" | "strike",
      phaseTime: 0,
      queuedStrikes: 0,
      pointerX: 0,
      pointerY: 0,
    };

    const syncShumokuTransform = () => {
      const s = Math.sin(physics.theta);
      const c = Math.cos(physics.theta);

      // Both ropes rotate identically around +Z: positive theta swings +X (toward bell)
      ropeRearPivot.rotation.z = physics.theta;
      ropeFrontPivot.rotation.z = physics.theta;

      // Striker follows the exact circular arc while remaining nearly horizontal
      strikerBody.position.set(restCenterX + ROPE_LENGTH * s, ANCHOR_Y - ROPE_LENGTH * c, 0);
      // Tiny natural inertia pitch (log tilts subtly as it accelerates)
      strikerBody.rotation.z = THREE.MathUtils.clamp(-physics.velocity * 0.012, -0.055, 0.055);

      // Trailing draw rope lags naturally behind horizontal acceleration
      drawRopePivot.rotation.z = THREE.MathUtils.clamp(-physics.theta * 0.55 - physics.velocity * 0.09, -0.75, 0.65);
    };

    syncShumokuTransform();

    // Pointer subtle parallax for stronger oblique 3D perception
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      physics.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      physics.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // Expose strike trigger
    triggerRef.current = () => {
      if (physics.phase === "idle") {
        physics.phase = "pullback";
        physics.phaseTime = 0;
      } else {
        // Fast, responsive re-strike on rapid tapping
        physics.queuedStrikes = Math.min(24, physics.queuedStrikes + 1);
        if (physics.phase === "pullback") {
          physics.phaseTime = Math.max(physics.phaseTime, 0.06);
        }
      }
    };
    strikeTriggerRef.current = () => triggerRef.current?.();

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
      const dt = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.04);
      previousTime = time;

      if (!reducedMotion) {
        // Subtle parallax camera orbit
        const targetCamX = baseCamPos.x + physics.pointerX * 0.48;
        const targetCamY = baseCamPos.y - physics.pointerY * 0.22;
        camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 3.5);
        camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 3.5);
        camera.lookAt(lookTarget);

        // Shumoku state machine + physical damped pendulum
        const fastMode = physics.queuedStrikes > 0;
        if (physics.phase === "pullback") {
          physics.phaseTime += dt;
          const target = fastMode ? -0.38 : THETA_BACK;
          const pullSpeed = fastMode ? 18 : 11;
          const prevTheta = physics.theta;
          physics.theta += (target - physics.theta) * Math.min(1, dt * pullSpeed);
          physics.velocity = dt > 0 ? (physics.theta - prevTheta) / dt : 0;

          if (physics.phaseTime >= (fastMode ? 0.08 : 0.14)) {
            physics.phase = "strike";
            physics.phaseTime = 0;
            physics.velocity = fastMode ? 7.8 : 6.4;
          }
        } else if (physics.phase === "strike") {
          physics.phaseTime += dt;
          const driveAccel = fastMode ? 24 : 18;
          physics.velocity += driveAccel * dt;
          physics.theta += physics.velocity * dt;

          // Exact contact with the bell's 撞座!
          if (physics.theta >= THETA_HIT) {
            physics.theta = THETA_HIT;
            // Rebound backward sharply
            physics.velocity = -(fastMode ? 2.4 : 2.9);
            // Bell recoils away in +X (positive rotation.z swings bottom rightward)
            physics.bellVel = Math.min(2.6, physics.bellVel + (fastMode ? 1.05 : 1.45));
            spawnStrikeEffect();

            if (physics.queuedStrikes > 0) {
              physics.queuedStrikes -= 1;
              physics.phase = "pullback";
              physics.phaseTime = 0;
            } else {
              physics.phase = "idle";
              physics.phaseTime = 0;
            }
          }
        } else {
          // Idle damped pendulum settling back at THETA_REST
          const restoring = -9.5 * Math.sin(physics.theta - THETA_REST);
          const damping = -3.4 * physics.velocity;
          physics.velocity += (restoring + damping) * dt;
          physics.theta += physics.velocity * dt;
          physics.theta = THREE.MathUtils.clamp(physics.theta, -0.68, THETA_HIT);
        }

        syncShumokuTransform();

        // Bell pendulum oscillation around pivot
        const bellRestore = -26 * Math.sin(physics.bellAngle);
        const bellDamp = -3.1 * physics.bellVel;
        physics.bellVel += (bellRestore + bellDamp) * dt;
        physics.bellAngle += physics.bellVel * dt;
        physics.bellAngle = THREE.MathUtils.clamp(physics.bellAngle, -0.14, 0.16);
        bellPivot.rotation.z = physics.bellAngle;

        // Strike flash decay
        strikeFlash.intensity *= Math.exp(-12 * dt);

        // Acoustic ring waves
        for (let i = waves.length - 1; i >= 0; i--) {
          const w = waves[i];
          w.age += dt;
          const p = w.age / w.maxAge;
          if (p >= 1) {
            waveGroup.remove(w.mesh);
            w.mesh.geometry.dispose();
            w.mesh.material.dispose();
            waves.splice(i, 1);
          } else {
            const scale = 1 + p * 7.5;
            w.mesh.scale.setScalar(scale);
            w.mesh.material.opacity = 0.85 * (1 - p) * (1 - p);
          }
        }

        // Brass spark particles
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.age += dt;
          const p = sp.age / sp.maxAge;
          if (p >= 1) {
            waveGroup.remove(sp.mesh);
            sp.mesh.geometry.dispose();
            sp.mesh.material.dispose();
            sparks.splice(i, 1);
          } else {
            sp.vel.y -= 3.8 * dt;
            sp.mesh.position.addScaledVector(sp.vel, dt);
            sp.mesh.material.opacity = (1 - p) * 0.95;
          }
        }

        // Falling snow
        const positions = snowGeometry.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          const yIndex = i * 3 + 1;
          positions[yIndex] -= dt * (0.45 + (i % 7) * 0.065);
          positions[i * 3] += Math.sin(time * 0.0005 + i) * dt * 0.09;
          if (positions[yIndex] < -0.1) {
            positions[yIndex] = 8.5 + Math.random() * 1.5;
            positions[i * 3] = (Math.random() - 0.5) * 19;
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
      triggerRef.current = null;
      strikeTriggerRef.current = null;
      prepareAudioRef.current = null;
      audioDisposed = true;
      pendingTone = null;
      for (const source of activeSources) {
        try { source.stop(); } catch { /* source may already have ended */ }
        source.disconnect();
      }
      for (const gain of activeGains) gain.disconnect();
      activeSources.clear();
      activeGains.clear();
      currentSource = null;
      currentGain = null;
      closeAudioContext();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      observer.disconnect();
      renderer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      });
    };
  }, []);

  return (
    <div className="bell3d-stage">
      <canvas ref={canvasRef} aria-label="雪が降る夜の鐘楼と梵鐘、左側の撞木を斜めから見た3Dシーン" />
      {failed && <div className="bell3d-fallback">3D表示を開始できませんでした。WebGLに対応したブラウザでお試しください。</div>}
      <div className="bell3d-vignette" />
      {finished && (
        <div className="bell3d-celebration" role="status" aria-live="polite">
          <span>2027 RINGS COMPLETE</span>
          <strong>2027回達成</strong>
          <small>願いを込めた鐘の音が、新しい一年へ。</small>
        </div>
      )}
    </div>
  );
}
