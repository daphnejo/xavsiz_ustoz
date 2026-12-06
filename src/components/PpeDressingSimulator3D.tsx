import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Hand,
  HardHat,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Lang } from '../types';

export type PpeStepId = 'helmet' | 'goggles_respirator' | 'earmuffs' | 'gloves_boots';

export const PPE_ORDER: PpeStepId[] = [
  'helmet',
  'goggles_respirator',
  'earmuffs',
  'gloves_boots',
];

export interface PpeStepMeta {
  id: PpeStepId;
  order: number;
  titleUz: string;
  titleRu: string;
  shortUz: string;
  shortRu: string;
  hintUz: string;
  hintRu: string;
  accentHex: string;
}

export const PPE_STEPS: PpeStepMeta[] = [
  {
    id: 'helmet',
    order: 1,
    titleUz: 'Himoya Kaskasi',
    titleRu: 'Защитная каска',
    shortUz: 'Kaska (#F59E0B)',
    shortRu: 'Каска (#F59E0B)',
    hintUz: 'Boş va yuqoridan zarbadan himoya',
    hintRu: 'Защита головы от ударов сверху',
    accentHex: '#F59E0B',
  },
  {
    id: 'goggles_respirator',
    order: 2,
    titleUz: 'Közoynak & Respirator',
    titleRu: 'Очки и респиратор',
    shortUz: 'Közoynak + FFP3',
    shortRu: 'Очки + FFP3',
    hintUz: 'Köz va nafas yöllarini çangdan himoya',
    hintRu: 'Защита глаз и дыхания от пыли',
    accentHex: '#38BDF8',
  },
  {
    id: 'earmuffs',
    order: 3,
    titleUz: 'Şovqinga Qarşi Quloqçin',
    titleRu: 'Противошумные наушники',
    shortUz: 'Quloqçin',
    shortRu: 'Наушники',
    hintUz: '95 dB sanoat şovqinidan himoya',
    hintRu: 'Защита от шума до 95 дБ',
    accentHex: '#FB923C',
  },
  {
    id: 'gloves_boots',
    order: 4,
    titleUz: 'Dielektrik Qölqop & Etik',
    titleRu: 'Диэл. перчатки и ботинки',
    shortUz: 'Qölqop + Etik',
    shortRu: 'Перчатки + Ботинки',
    hintUz: 'Elektr toki va oğir zarbadan himoya',
    hintRu: 'Защита от тока и тяжёлых ударов',
    accentHex: '#FACC15',
  },
];

// Display cards slightly shuffled so clicking in the right order is an authentic challenge
const DISPLAY_CARD_ORDER: PpeStepId[] = [
  'gloves_boots',
  'helmet',
  'earmuffs',
  'goggles_respirator',
];

export interface PpeFeedbackState {
  tone: 'info' | 'step' | 'error' | 'success';
  title: string;
  message: string;
}

interface PpeDressingSimulator3DProps {
  lang: Lang;
  theme: 'dark' | 'light';
  machineName: string;
  equipped: PpeStepId[];
  errorItemId: PpeStepId | null;
  errorVersion: number;
  feedback: PpeFeedbackState | null;
  soundEnabled: boolean;
  transitioningToStage2: boolean;
  onAttemptEquip: (id: PpeStepId) => void;
  onToggleSound: () => void;
  onReset: () => void;
  onProceedToStage2: () => void;
}

function createHazardStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0F172A';
  const step = 32;
  for (let x = -64; x < canvas.width + 64; x += step * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + step, 0);
    ctx.lineTo(x + step - 42, canvas.height);
    ctx.lineTo(x - 42, canvas.height);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isDark ? '#0B1120' : '#E8EEF5';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.05)' : 'rgba(15,23,42,0.04)';
  ctx.lineWidth = 1;
  for (let i = 64; i < 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function buildHelmetMesh(): THREE.Group {
  const g = new THREE.Group();
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.14,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.1,
  });
  const emblemMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.1,
  });

  // Main dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    amberMat
  );
  dome.castShadow = true;
  g.add(dome);

  // Lower shell band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.192, 0.045, 28), amberMat);
  band.position.y = -0.025;
  band.castShadow = true;
  g.add(band);

  // Front visor brim
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.016, 28), amberMat);
  brim.scale.set(0.98, 1, 1.18);
  brim.position.set(0, -0.044, 0.045);
  brim.rotation.x = 0.08;
  brim.castShadow = true;
  g.add(brim);

  // Crown safety rib
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.045, 0.28), amberMat);
  rib.position.set(0, 0.165, 0.01);
  rib.castShadow = true;
  g.add(rib);

  // White front shield emblem
  const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.058, 0.016), emblemMat);
  emblem.position.set(0, 0.055, 0.175);
  emblem.rotation.x = -0.22;
  g.add(emblem);

  // Suspension inner ring
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 24), darkMat);
  inner.rotation.x = Math.PI / 2;
  inner.position.y = -0.042;
  g.add(inner);

  return g;
}

function buildGogglesRespiratorMesh(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.2,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.55,
    transparent: true,
    opacity: 0.82,
    ior: 1.45,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.2,
  });

  // Goggles frame & visor (positioned at eye level relative to face center)
  const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.072, 0.075), frameMat);
  goggleFrame.position.set(0, 0.055, 0.135);
  goggleFrame.castShadow = true;
  g.add(goggleFrame);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.222, 0.056, 0.022), lensMat);
  visor.position.set(0, 0.055, 0.168);
  g.add(visor);

  // Goggles elastic strap around head
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.011, 8, 28), frameMat);
  strap.rotation.x = Math.PI / 2;
  strap.position.set(0, 0.055, 0.0);
  g.add(strap);

  // FFP3 Respirator cup (nose/mouth)
  const cup = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.11, 16), maskMat);
  cup.rotation.x = Math.PI * 0.52;
  cup.scale.set(1.02, 1.0, 0.92);
  cup.position.set(0, -0.045, 0.155);
  cup.castShadow = true;
  g.add(cup);

  // Front exhale valve
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.018, 16), accentMat);
  valve.rotation.x = Math.PI / 2;
  valve.position.set(0, -0.048, 0.205);
  g.add(valve);

  // Dual side filter cartridges
  for (const side of [-1, 1]) {
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.034, 18), maskMat);
    filter.rotation.z = Math.PI / 2;
    filter.rotation.y = side * -0.42;
    filter.position.set(side * 0.085, -0.05, 0.142);
    filter.castShadow = true;
    g.add(filter);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 18), accentMat);
    ring.rotation.y = Math.PI / 2 + side * -0.42;
    ring.position.set(side * 0.101, -0.05, 0.148);
    g.add(ring);
  }

  // Lower respirator strap
  const maskStrap = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.008, 8, 28), maskMat);
  maskStrap.rotation.x = Math.PI / 2;
  maskStrap.position.set(0, -0.045, 0.0);
  g.add(maskStrap);

  return g;
}

function buildEarmuffsMesh(): THREE.Group {
  const g = new THREE.Group();
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.55,
  });
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    roughness: 0.28,
    metalness: 0.16,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.05,
  });

  // Overhead spring arc (fits cleanly around helmet sides)
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.014, 10, 28, Math.PI),
    bandMat
  );
  arc.position.set(0, 0.015, 0);
  g.add(arc);

  for (const side of [-1, 1]) {
    // Acoustic ear cup
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), cupMat);
    cup.scale.set(0.55, 1.15, 0.92);
    cup.position.set(side * 0.185, -0.01, 0);
    cup.castShadow = true;
    g.add(cup);

    // Memory foam cushion ring
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 10, 18), padMat);
    pad.rotation.y = Math.PI / 2;
    pad.scale.set(0.92, 1.12, 1);
    pad.position.set(side * 0.164, -0.01, 0);
    g.add(pad);
  }

  return g;
}

function buildGloveMesh(side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.05,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.45,
    metalness: 0.05,
  });

  // Gauntlet cuff
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.11, 14), cuffMat);
  cuff.position.y = 0.045;
  cuff.castShadow = true;
  g.add(cuff);

  // Palm / mitten body
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.105, 0.064), rubberMat);
  palm.position.y = -0.048;
  palm.castShadow = true;
  g.add(palm);

  // Fingers cap
  const fingers = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), rubberMat);
  fingers.scale.set(1.0, 0.68, 0.72);
  fingers.position.y = -0.102;
  g.add(fingers);

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.04, 6, 10), rubberMat);
  thumb.position.set(side * -0.048, -0.045, 0.025);
  thumb.rotation.z = side * 0.55;
  g.add(thumb);

  return g;
}

function buildBootMesh(): THREE.Group {
  const g = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.15,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.5,
    metalness: 0.1,
  });

  // Ankle shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.076, 0.14, 14), leatherMat);
  shaft.position.set(0, 0.08, -0.01);
  shaft.castShadow = true;
  g.add(shaft);

  // Foot body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.085, 0.245), leatherMat);
  body.position.set(0, 0.042, 0.045);
  body.castShadow = true;
  g.add(body);

  // Steel-toe amber cap
  const toe = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    soleMat
  );
  toe.scale.set(0.98, 0.72, 1.05);
  toe.position.set(0, 0.018, 0.15);
  g.add(toe);

  // Dielectric amber sole
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.028, 0.275), soleMat);
  sole.position.set(0, 0.012, 0.055);
  g.add(sole);

  return g;
}

function PpeStepIcon({ id, className }: { id: PpeStepId; className?: string }) {
  if (id === 'helmet') return <HardHat className={className} />;
  if (id === 'goggles_respirator') return <Eye className={className} />;
  if (id === 'earmuffs') return <Headphones className={className} />;
  return <Hand className={className} />;
}

export function PpeDressingSimulator3D({
  lang,
  theme,
  machineName,
  equipped,
  errorItemId,
  errorVersion,
  feedback,
  soundEnabled,
  transitioningToStage2,
  onAttemptEquip,
  onToggleSound,
  onReset,
  onProceedToStage2,
}: PpeDressingSimulator3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<{ id: PpeStepId; x: number; y: number } | null>(null);

  // Mutable refs for animation loop without recreating WebGLRenderer
  const equippedRef = useRef<Set<PpeStepId>>(new Set(equipped));
  const onAttemptEquipRef = useRef(onAttemptEquip);
  const shakeStateRef = useRef<{ id: PpeStepId | null; time: number }>({ id: null, time: 0 });
  const transitioningRef = useRef(transitioningToStage2);

  useEffect(() => {
    equippedRef.current = new Set(equipped);
  }, [equipped]);

  useEffect(() => {
    onAttemptEquipRef.current = onAttemptEquip;
  }, [onAttemptEquip]);

  useEffect(() => {
    if (errorItemId && errorVersion > 0) {
      shakeStateRef.current = { id: errorItemId, time: 0.55 };
    }
  }, [errorItemId, errorVersion]);

  useEffect(() => {
    transitioningRef.current = transitioningToStage2;
  }, [transitioningToStage2]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isDark = theme === 'dark';
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x0b1120 : 0xe8eef5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 6.5, 16);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 1.58, 4.15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.12 : 1.05;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.12, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Lights
    const hemi = new THREE.HemisphereLight(
      isDark ? 0xcbd5e1 : 0xffffff,
      isDark ? 0x1e293b : 0x94a3b8,
      isDark ? 0.65 : 0.9
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, isDark ? 2.1 : 2.3);
    keyLight.position.set(3.2, 5.2, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, isDark ? 1.1 : 0.65);
    rimLight.position.set(-3.5, 3.4, -2.5);
    scene.add(rimLight);

    const amberFill = new THREE.PointLight(0xf59e0b, isDark ? 1.4 : 0.5, 6);
    amberFill.position.set(0, 0.35, 1.5);
    scene.add(amberFill);

    // Floor Grid
    const floorTex = createFloorGridTexture(isDark);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.14;
    floor.receiveShadow = true;
    scene.add(floor);

    // Industrial Safety Platform
    const stripeTex = createHazardStripeTexture();
    const platformBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.22, 0.14, 48),
      new THREE.MeshStandardMaterial({
        map: stripeTex,
        roughness: 0.5,
        metalness: 0.2,
      })
    );
    platformBase.position.y = -0.07;
    platformBase.receiveShadow = true;
    scene.add(platformBase);

    const platformTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.06, 0.02, 48),
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x161f31 : 0xdbe3ec,
        roughness: 0.55,
        metalness: 0.35,
      })
    );
    platformTop.position.y = 0.0;
    platformTop.receiveShadow = true;
    scene.add(platformTop);

    const statusRingMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const statusRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.02, 12, 64), statusRingMat);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.y = 0.018;
    scene.add(statusRing);

    // =========================================================
    // STYLIZED 3D INDUSTRIAL WORKER MANNEQUIN
    // =========================================================
    const workerRoot = new THREE.Group();
    scene.add(workerRoot);

    const uniformMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.08,
    });
    const vestMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.48,
      metalness: 0.06,
    });
    const reflectMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.75,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xe0b08a,
      roughness: 0.58,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.85,
    });
    const plainShoeMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.78,
    });

    // Legs
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.62, 8, 16), uniformMat);
      leg.position.set(side * 0.145, 0.45, 0);
      leg.castShadow = true;
      workerRoot.add(leg);

      // Reflective knee band
      const kneeBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.092, 0.036, 18),
        reflectMat
      );
      kneeBand.position.set(side * 0.145, 0.41, 0);
      workerRoot.add(kneeBand);

      // Plain starter shoe (hidden once dielectric boots snap on)
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.2), plainShoeMat);
      shoe.position.set(side * 0.145, 0.035, 0.035);
      shoe.castShadow = true;
      workerRoot.add(shoe);
    }

    // Pelvis / Belt
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), uniformMat);
    pelvis.position.set(0, 0.8, 0);
    pelvis.castShadow = true;
    workerRoot.add(pelvis);

    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.042, 0.255),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.3 })
    );
    belt.position.set(0, 0.87, 0);
    workerRoot.add(belt);

    // Upper body group (subtle breathing animation)
    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.88, 0);
    workerRoot.add(upperBody);

    // Shirt torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.24), uniformMat);
    torso.position.set(0, 0.25, 0);
    torso.castShadow = true;
    upperBody.add(torso);

    // High-Vis Safety Vest
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.475, 0.45, 0.262), vestMat);
    vest.position.set(0, 0.24, 0);
    vest.castShadow = true;
    upperBody.add(vest);

    // Silver reflective horizontal stripes on vest
    for (const ry of [0.11, 0.25]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.484, 0.035, 0.27), reflectMat);
      stripe.position.set(0, ry, 0);
      upperBody.add(stripe);
    }
    // Vertical shoulder reflective stripes
    for (const side of [-1, 1]) {
      const vStripe = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.455, 0.27), reflectMat);
      vStripe.position.set(side * 0.135, 0.242, 0);
      upperBody.add(vStripe);
    }

    // Front zipper line
    const zipper = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.455, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.3 })
    );
    zipper.position.set(0, 0.24, 0.132);
    upperBody.add(zipper);

    // Arms & bare hands
    const leftHandAnchor = new THREE.Vector3(-0.37, 0.88 + 0.03, 0.06);
    const rightHandAnchor = new THREE.Vector3(0.37, 0.88 + 0.03, 0.06);

    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), uniformMat);
      shoulder.position.set(side * 0.275, 0.43, 0);
      shoulder.castShadow = true;
      upperBody.add(shoulder);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 8, 14), uniformMat);
      arm.position.set(side * 0.33, 0.22, 0.025);
      arm.rotation.z = side * 0.2;
      arm.rotation.x = -0.1;
      arm.castShadow = true;
      upperBody.add(arm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skinMat);
      hand.scale.set(0.9, 1.15, 0.72);
      hand.position.set(side * 0.37, 0.01, 0.055);
      hand.castShadow = true;
      upperBody.add(hand);
    }

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.1, 16), skinMat);
    neck.position.set(0, 0.52, 0);
    upperBody.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.69, 0); // World y ≈ 1.57
    upperBody.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 28, 22), skinMat);
    head.scale.set(0.95, 1.08, 0.98);
    head.castShadow = true;
    headGroup.add(head);

    // Short hair cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.157, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.47),
      hairMat
    );
    hair.scale.set(0.96, 1.07, 0.99);
    hair.position.set(0, 0.012, -0.008);
    headGroup.add(hair);

    // Subtle facial features so goggles & respirator alignment reads clearly
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), eyeMat);
      eye.position.set(side * 0.05, 0.032, 0.142);
      headGroup.add(eye);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
      ear.scale.set(0.45, 1.05, 0.7);
      ear.position.set(side * 0.148, 0.005, 0);
      headGroup.add(ear);
    }

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 8), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.0, 0.156);
    headGroup.add(nose);

    // =========================================================
    // FLOATING INTERACTIVE 3D PPE GEAR ITEMS + PEDESTALS
    // =========================================================
    interface AnimatedPpeItem {
      id: PpeStepId;
      group: THREE.Group;
      hitbox: THREE.Mesh;
      ring: THREE.Mesh;
      ringMat: THREE.MeshStandardMaterial;
      floatPos: THREE.Vector3;
      targetPos: THREE.Vector3;
      floatScale: number;
      targetScale: number;
      progress: number;
      phase: number;
    }

    const hitboxes: THREE.Mesh[] = [];
    const createPedestalRing = (pos: THREE.Vector3, colorHex: number) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.65,
        roughness: 0.3,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 10, 32), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(pos.x, pos.y - 0.19, pos.z);
      scene.add(ring);
      return { ring, mat };
    };

    const createHitbox = (id: PpeStepId, radius: number) => {
      const hb = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hb.userData.ppeId = id;
      hitboxes.push(hb);
      return hb;
    };

    // 1. Helmet
    const helmetFloat = new THREE.Vector3(-1.32, 1.84, 0.32);
    const helmetTarget = new THREE.Vector3(0, 1.655, 0.0);
    const helmetGroup = buildHelmetMesh();
    helmetGroup.position.copy(helmetFloat);
    const helmetHb = createHitbox('helmet', 0.32);
    helmetGroup.add(helmetHb);
    scene.add(helmetGroup);
    const helmetPed = createPedestalRing(helmetFloat, 0xf59e0b);

    // 2. Goggles & Respirator
    const gogFloat = new THREE.Vector3(1.32, 1.78, 0.36);
    const gogTarget = new THREE.Vector3(0, 1.545, 0.0);
    const gogGroup = buildGogglesRespiratorMesh();
    gogGroup.position.copy(gogFloat);
    const gogHb = createHitbox('goggles_respirator', 0.3);
    gogGroup.add(gogHb);
    scene.add(gogGroup);
    const gogPed = createPedestalRing(gogFloat, 0x38bdf8);

    // 3. Ear Defenders
    const earFloat = new THREE.Vector3(-1.38, 1.18, 0.52);
    const earTarget = new THREE.Vector3(0, 1.575, 0.0);
    const earGroup = buildEarmuffsMesh();
    earGroup.position.copy(earFloat);
    const earHb = createHitbox('earmuffs', 0.31);
    earGroup.add(earHb);
    scene.add(earGroup);
    const earPed = createPedestalRing(earFloat, 0xfb923c);

    // 4. Dielectric Gloves & Boots (grouped while floating, splits cleanly onto hands & feet!)
    const gbFloat = new THREE.Vector3(1.36, 1.08, 0.52);
    const gbHolder = new THREE.Group();
    gbHolder.position.copy(gbFloat);
    const gbHb = createHitbox('gloves_boots', 0.38);
    gbHolder.add(gbHb);
    scene.add(gbHolder);
    const gbPed = createPedestalRing(gbFloat, 0xfacc15);

    const leftGlove = buildGloveMesh(-1);
    const rightGlove = buildGloveMesh(1);
    const leftBoot = buildBootMesh();
    const rightBoot = buildBootMesh();
    scene.add(leftGlove, rightGlove, leftBoot, rightBoot);

    const items: AnimatedPpeItem[] = [
      {
        id: 'helmet',
        group: helmetGroup,
        hitbox: helmetHb,
        ring: helmetPed.ring,
        ringMat: helmetPed.mat,
        floatPos: helmetFloat,
        targetPos: helmetTarget,
        floatScale: 1.18,
        targetScale: 1.0,
        progress: equippedRef.current.has('helmet') ? 1 : 0,
        phase: 0,
      },
      {
        id: 'goggles_respirator',
        group: gogGroup,
        hitbox: gogHb,
        ring: gogPed.ring,
        ringMat: gogPed.mat,
        floatPos: gogFloat,
        targetPos: gogTarget,
        floatScale: 1.25,
        targetScale: 1.0,
        progress: equippedRef.current.has('goggles_respirator') ? 1 : 0,
        phase: 1.5,
      },
      {
        id: 'earmuffs',
        group: earGroup,
        hitbox: earHb,
        ring: earPed.ring,
        ringMat: earPed.mat,
        floatPos: earFloat,
        targetPos: earTarget,
        floatScale: 1.18,
        targetScale: 1.0,
        progress: equippedRef.current.has('earmuffs') ? 1 : 0,
        phase: 3.1,
      },
    ];
    let gbProgress = equippedRef.current.has('gloves_boots') ? 1 : 0;

    // Raycaster interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredId: PpeStepId | null = null;
    let downX = 0;
    let downY = 0;

    const getHitId = (clientX: number, clientY: number): PpeStepId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitboxes, false);
      for (const h of hits) {
        const id = h.object.userData.ppeId as PpeStepId | undefined;
        if (id && !equippedRef.current.has(id)) return id;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const id = getHitId(e.clientX, e.clientY);
      hoveredId = id;
      renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      if (id) {
        setHovered({ id, x: e.clientX - rect.left, y: e.clientY - rect.top });
      } else {
        setHovered(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return; // drag orbit
      const id = getHitId(e.clientX, e.clientY);
      if (id) {
        onAttemptEquipRef.current(id);
      }
    };

    const onPointerLeave = () => {
      hoveredId = null;
      setHovered(null);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // Temp vectors
    const tmpPos = new THREE.Vector3();
    const lgFloat = new THREE.Vector3();
    const rgFloat = new THREE.Vector3();
    const lbFloat = new THREE.Vector3();
    const rbFloat = new THREE.Vector3();
    const lbTarget = new THREE.Vector3(-0.145, 0.005, 0.0);
    const rbTarget = new THREE.Vector3(0.145, 0.005, 0.0);
    const camGoal = new THREE.Vector3(0, 1.52, 2.25);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.001;

      const eqSet = equippedRef.current;
      const allEquipped = eqSet.size === 4;

      // Subtle breathing idle on upper body
      const breathY = Math.sin(elapsed * 2.1) * 0.008;
      upperBody.position.y = 0.88 + breathY;

      // Shake decay on wrong-order click
      if (shakeStateRef.current.time > 0) {
        shakeStateRef.current.time = Math.max(0, shakeStateRef.current.time - dt);
      }
      const isShaking = shakeStateRef.current.time > 0;

      // Update floor perimeter status ring color
      if (isShaking) {
        statusRingMat.color.setHex(0xef4444);
        statusRingMat.emissive.setHex(0xef4444);
        statusRingMat.emissiveIntensity = 1.4;
      } else if (allEquipped) {
        statusRingMat.color.setHex(0x10b981);
        statusRingMat.emissive.setHex(0x10b981);
        statusRingMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 4) * 0.25;
      } else {
        statusRingMat.color.setHex(0xf59e0b);
        statusRingMat.emissive.setHex(0xf59e0b);
        statusRingMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 2.4) * 0.15;
      }

      // Animate Helmet, Goggles+Respirator, Earmuffs
      for (const item of items) {
        const want = eqSet.has(item.id) ? 1 : 0;
        item.progress += (want - item.progress) * Math.min(1, dt * 6.5);
        if (Math.abs(want - item.progress) < 0.002) item.progress = want;

        const t = easeOutCubic(item.progress);
        const bob = (1 - t) * Math.sin(elapsed * 2.3 + item.phase) * 0.055;
        const arcLift = Math.sin(t * Math.PI) * 0.34;
        const isErr = isShaking && shakeStateRef.current.id === item.id;
        const shakeX = isErr ? Math.sin(elapsed * 55) * 0.075 : 0;

        tmpPos.lerpVectors(item.floatPos, item.targetPos, t);
        tmpPos.x += shakeX;
        tmpPos.y += bob + arcLift + t * breathY;
        item.group.position.copy(tmpPos);

        // Rotate gently while floating, snap straight when worn
        item.group.rotation.y = (1 - t) * Math.sin(elapsed * 1.15 + item.phase) * 0.55;
        item.group.rotation.z = isErr ? Math.sin(elapsed * 45) * 0.18 : 0;

        const isHov = hoveredId === item.id && want === 0;
        const sc = THREE.MathUtils.lerp(
          item.floatScale * (isHov ? 1.14 : 1.0),
          item.targetScale,
          t
        );
        item.group.scale.setScalar(sc);

        // Pedestal ring fades out as item leaves
        item.ring.visible = t < 0.92;
        item.ringMat.opacity = (1 - t) * (isHov ? 0.95 : 0.52);
        item.ringMat.emissiveIntensity = isErr ? 1.8 : isHov ? 1.3 : 0.55;
        item.ringMat.color.setHex(
          isErr
            ? 0xef4444
            : item.id === 'helmet'
            ? 0xf59e0b
            : item.id === 'goggles_respirator'
            ? 0x38bdf8
            : 0xfb923c
        );
        item.ring.scale.setScalar(isHov ? 1.14 : 1.0);
      }

      // Animate Gloves + Boots bundle (splits cleanly onto hands & feet!)
      const wantGb = eqSet.has('gloves_boots') ? 1 : 0;
      gbProgress += (wantGb - gbProgress) * Math.min(1, dt * 6.5);
      if (Math.abs(wantGb - gbProgress) < 0.002) gbProgress = wantGb;

      const tGb = easeOutCubic(gbProgress);
      const bobGb = (1 - tGb) * Math.sin(elapsed * 2.2 + 4.4) * 0.05;
      const isErrGb = isShaking && shakeStateRef.current.id === 'gloves_boots';
      const shakeGbX = isErrGb ? Math.sin(elapsed * 55) * 0.08 : 0;
      const isHovGb = hoveredId === 'gloves_boots' && wantGb === 0;

      gbHolder.position.set(gbFloat.x + shakeGbX, gbFloat.y + bobGb, gbFloat.z);

      lgFloat.set(gbFloat.x - 0.1 + shakeGbX, gbFloat.y + 0.12 + bobGb, gbFloat.z + 0.02);
      rgFloat.set(gbFloat.x + 0.1 + shakeGbX, gbFloat.y + 0.12 + bobGb, gbFloat.z + 0.02);
      lbFloat.set(gbFloat.x - 0.11 + shakeGbX, gbFloat.y - 0.12 + bobGb, gbFloat.z - 0.02);
      rbFloat.set(gbFloat.x + 0.11 + shakeGbX, gbFloat.y - 0.12 + bobGb, gbFloat.z - 0.02);

      const arcGb = Math.sin(tGb * Math.PI) * 0.25;
      leftGlove.position.lerpVectors(lgFloat, leftHandAnchor, tGb);
      leftGlove.position.y += arcGb + tGb * breathY;
      rightGlove.position.lerpVectors(rgFloat, rightHandAnchor, tGb);
      rightGlove.position.y += arcGb + tGb * breathY;

      leftBoot.position.lerpVectors(lbFloat, lbTarget, tGb);
      leftBoot.position.y += arcGb * 0.45;
      rightBoot.position.lerpVectors(rbFloat, rbTarget, tGb);
      rightBoot.position.y += arcGb * 0.45;

      const rotFloat = (1 - tGb) * Math.sin(elapsed * 1.1) * 0.35;
      leftGlove.rotation.set(0, rotFloat, tGb * -0.18);
      rightGlove.rotation.set(0, rotFloat, tGb * 0.18);
      leftBoot.rotation.set(0, rotFloat, 0);
      rightBoot.rotation.set(0, rotFloat, 0);

      const gbSc = THREE.MathUtils.lerp(isHovGb ? 1.06 : 0.92, 1.0, tGb);
      leftGlove.scale.setScalar(gbSc);
      rightGlove.scale.setScalar(gbSc);
      leftBoot.scale.setScalar(THREE.MathUtils.lerp(isHovGb ? 0.88 : 0.78, 1.0, tGb));
      rightBoot.scale.setScalar(THREE.MathUtils.lerp(isHovGb ? 0.88 : 0.78, 1.0, tGb));

      gbPed.ring.visible = tGb < 0.92;
      gbPed.mat.opacity = (1 - tGb) * (isHovGb ? 0.95 : 0.52);
      gbPed.mat.color.setHex(isErrGb ? 0xef4444 : 0xfacc15);
      gbPed.mat.emissiveIntensity = isErrGb ? 1.8 : isHovGb ? 1.3 : 0.55;
      gbPed.ring.scale.setScalar(isHovGb ? 1.15 : 1.0);

      // Gentle celebration turn when all 4 PPE items are equipped
      if (allEquipped && !transitioningRef.current) {
        workerRoot.rotation.y = Math.sin(elapsed * 0.9) * 0.28;
        helmetGroup.rotation.y = workerRoot.rotation.y;
        gogGroup.rotation.y = workerRoot.rotation.y;
        earGroup.rotation.y = workerRoot.rotation.y;
      } else {
        workerRoot.rotation.y *= 0.92;
      }

      // Smooth camera swoop-forward when transitioning to Stage 2
      if (transitioningRef.current) {
        camera.position.lerp(camGoal, Math.min(1, dt * 4.5));
        controls.target.lerp(new THREE.Vector3(0, 1.48, -0.4), Math.min(1, dt * 4.5));
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      floorTex.dispose();
      stripeTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  const allDone = equipped.length === 4;
  const hoveredMeta = hovered ? PPE_STEPS.find((s) => s.id === hovered.id) : null;

  return (
    <div className="flex flex-col">
      {/* Interactive 3D Canvas Stage */}
      <div
        className={`relative h-[380px] sm:h-[440px] w-full overflow-hidden transition-opacity duration-500 ${
          transitioningToStage2 ? 'opacity-25' : 'opacity-100'
        }`}
      >
        <div ref={containerRef} className="w-full h-full" />

        {/* Top-Left HUD Badge */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-col gap-1.5 max-w-[70%]">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/75 dark:bg-slate-950/85 backdrop-blur-md border border-white/15 text-slate-100 text-xs font-semibold w-fit">
            <HardHat className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              {lang === 'uz'
                ? '1-Bosqiç: 3D Himoya Vositalarini Kiyiş'
                : 'Этап 1: Надевание СИЗ в 3D'}
            </span>
          </div>
          <p className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-slate-950/60 backdrop-blur-sm text-slate-200 w-fit">
            {machineName} · {equipped.length}/4 {lang === 'uz' ? 'kiyildi' : 'надето'}
          </p>
        </div>

        {/* Top-Right Controls: Sound/Voice + Reset */}
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            title={lang === 'uz' ? 'Ovoz / AI ovozi' : 'Звук / Голос AI'}
            aria-label={lang === 'uz' ? 'Ovozni almaştiriş' : 'Переключить звук'}
            className="p-2 rounded-lg bg-slate-950/75 hover:bg-slate-950/90 backdrop-blur-md border border-white/15 text-slate-100 cursor-pointer transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            title={lang === 'uz' ? 'Qayta kiyiş' : 'Сбросить СИЗ'}
            aria-label={lang === 'uz' ? 'Qayta boşlaş' : 'Начать заново'}
            className="p-2 rounded-lg bg-slate-950/75 hover:bg-slate-950/90 backdrop-blur-md border border-white/15 text-slate-100 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* 3D Hover Tooltip */}
        {hovered && hoveredMeta && (
          <div
            className="pointer-events-none absolute z-20 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-amber-400/50 text-slate-50 text-xs font-semibold shadow-lg -translate-x-1/2 -translate-y-full"
            style={{ left: hovered.x, top: Math.max(44, hovered.y - 12) }}
          >
            <p>{lang === 'uz' ? hoveredMeta.titleUz : hoveredMeta.titleRu}</p>
            <p className="text-[10px] font-normal text-amber-300">
              {lang === 'uz' ? 'Kiyiş uçun bosing' : 'Нажмите, чтобы надеть'}
            </p>
          </div>
        )}

        {/* Green Celebration Overlay Badge when 4/4 PPE Worn */}
        {allDone && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col sm:flex-row items-center gap-2.5 px-4 py-2.5 rounded-xl bg-emerald-600/95 backdrop-blur-md border border-emerald-300/60 text-white shadow-xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold whitespace-nowrap">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{lang === 'uz' ? 'PPE 100% Tayyor!' : 'СИЗ готовы на 100%!'}</span>
            </div>
            <button
              type="button"
              onClick={onProceedToStage2}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950 hover:bg-slate-900 text-emerald-300 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>
                {lang === 'uz' ? '3D Stanokka Ötiş' : 'К 3D-станку'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Subtle Orbit Hint */}
        {!allDone && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-slate-950/55 backdrop-blur-sm text-[11px] text-slate-200 whitespace-nowrap">
            {lang === 'uz'
              ? '3D buyumlarni töğri tartibda bosing yoki aylantiring'
              : 'Нажимайте 3D-предметы в верном порядке или вращайте сцену'}
          </div>
        )}
      </div>

      {/* Feedback Banner (Order Error / Step Confirmed / Success) */}
      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`px-4 sm:px-5 py-3 border-t flex items-start gap-2.5 text-xs sm:text-sm ${
            feedback.tone === 'error'
              ? 'bg-rose-500/12 border-rose-500/40 text-rose-800 dark:text-rose-200'
              : feedback.tone === 'success'
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : feedback.tone === 'step'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-900 dark:text-amber-100'
              : 'bg-slate-100 dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {feedback.tone === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                feedback.tone === 'success'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            />
          )}
          <div className="space-y-0.5">
            <p className="font-bold text-xs">{feedback.title}</p>
            <p className="text-xs leading-relaxed">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* Bottom Interactive PPE Equipment Cards */}
      <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1424] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {lang === 'uz'
              ? 'Şaxsiy himoya vositalarini töğri tartibda kiydiring:'
              : 'Наденьте СИЗ в правильной последовательности:'}
          </span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {equipped.length}/4 · {Math.round((equipped.length / 4) * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DISPLAY_CARD_ORDER.map((id) => {
            const meta = PPE_STEPS.find((s) => s.id === id)!;
            const isWorn = equipped.includes(id);
            const isErr = errorItemId === id && feedback?.tone === 'error';
            return (
              <button
                key={id}
                type="button"
                disabled={isWorn}
                onClick={() => onAttemptEquip(id)}
                className={`group text-left rounded-xl p-3 border transition-all flex flex-col justify-between gap-2 ${
                  isWorn
                    ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-900 dark:text-emerald-200 cursor-default'
                    : isErr
                    ? 'bg-rose-500/12 border-rose-500 text-rose-900 dark:text-rose-200 cursor-pointer'
                    : 'bg-white dark:bg-[#161F31] border-slate-200 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-400 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isWorn
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors'
                    }`}
                  >
                    {isWorn ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <PpeStepIcon id={id} className="w-4 h-4" />
                    )}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isWorn
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isWorn ? `#${meta.order} ✓` : lang === 'uz' ? 'Kiyiş' : 'Надеть'}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                    {lang === 'uz' ? meta.titleUz : meta.titleRu}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                    {lang === 'uz' ? meta.hintUz : meta.hintRu}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
