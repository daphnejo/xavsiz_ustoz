import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  ZapOff,
} from 'lucide-react';
import {
  SIM_3D_UI,
  type CameraPresetId,
  type HotspotId,
  type MachineMission3D,
} from '../data/missions3d';
import {
  buildProceduralMachine,
  createContactShadowTexture,
  createFloorGridTexture,
  type BuiltMachine,
  type MachineStateSnapshot,
} from '../three/machineBuilders';
import type { Equipment, Lang } from '../types';
import { EquipmentImage } from './EquipmentVisual';

interface MachineSimulator3DProps {
  equipment: Equipment;
  mission: MachineMission3D;
  lang: Lang;
  theme: 'dark' | 'light';
  powerOff: boolean;
  lotoLocked: boolean;
  hazardCleared: boolean;
  timeLeft: number;
  timerLabel: string;
  soundEnabled: boolean;
  activePreset: CameraPresetId;
  presetVersion: number;
  flashAlarm: boolean;
  shakeVersion: number;
  cadLabel: string;
  onHotspotClick: (id: HotspotId) => void;
  onSelectPreset: (preset: CameraPresetId) => void;
  onToggleSound: () => void;
  onReset: () => void;
}

interface HoveredTooltip {
  id: HotspotId;
  x: number;
  y: number;
}

// Reusable math helpers outside render loop (zero GC churn)
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetControls = new THREE.Vector3();
const _projectVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface HotspotVisual {
  id: HotspotId;
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  hitProxy: THREE.Mesh;
}

export function MachineSimulator3D({
  equipment,
  mission,
  lang,
  theme,
  powerOff,
  lotoLocked,
  hazardCleared,
  timeLeft,
  timerLabel,
  soundEnabled,
  activePreset,
  presetVersion,
  flashAlarm,
  shakeVersion,
  cadLabel,
  onHotspotClick,
  onSelectPreset,
  onToggleSound,
  onReset,
}: MachineSimulator3DProps) {
  const ui = SIM_3D_UI[lang];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hovered, setHovered] = useState<HoveredTooltip | null>(null);

  // Live refs read by the animation loop without tearing down WebGL
  const stateRef = useRef<MachineStateSnapshot>({ powerOff, lotoLocked, hazardCleared });
  stateRef.current = { powerOff, lotoLocked, hazardCleared };

  const missionRef = useRef(mission);
  missionRef.current = mission;

  const onHotspotClickRef = useRef(onHotspotClick);
  onHotspotClickRef.current = onHotspotClick;

  const hoveredIdRef = useRef<HotspotId | null>(null);
  const shakeEnergyRef = useRef(0);

  // Scene internal refs for incremental updates (equipment, theme, camera preset)
  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    floorMat: THREE.MeshStandardMaterial;
    floorTex: THREE.CanvasTexture;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    machineHolder: THREE.Group;
    hotspotHolder: THREE.Group;
    builtMachine: BuiltMachine | null;
    hotspots: HotspotVisual[];
    hitProxies: THREE.Mesh[];
    maxAniso: number;
    transitioning: boolean;
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
  } | null>(null);

  // Trigger micro-shake when shakeVersion increments
  useEffect(() => {
    if (shakeVersion > 0) {
      shakeEnergyRef.current = 0.28;
    }
  }, [shakeVersion]);

  // Initialize WebGLRenderer & Scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    const scene = new THREE.Scene();
    const isDarkInit = theme === 'dark';
    const bgHex = isDarkInit ? 0x0a101d : 0xe9eef5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.036);

    // Mandatory studio environment reflection map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const initPreset = missionRef.current.cameraPresets.overview;
    camera.position.set(initPreset.position.x, initPreset.position.y, initPreset.position.z);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.2;
    controls.target.set(initPreset.target.x, initPreset.target.y, initPreset.target.z);
    controls.update();

    // Three-point warm/cool industrial studio lighting rig
    const hemiLight = new THREE.HemisphereLight(
      isDarkInit ? 0xbcd4f5 : 0xf8fafc,
      isDarkInit ? 0x1e293b : 0x94a3b8,
      isDarkInit ? 0.72 : 0.95
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, isDarkInit ? 2.15 : 2.35);
    keyLight.position.set(7.5, 11, 6.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 6.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Ground floor bay plane + grid
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createFloorGridTexture(isDarkInit, maxAniso);
    const floorGeo = new THREE.PlaneGeometry(42, 42);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft radial contact shadow plane directly under machine
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(7.2, 5.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: isDarkInit ? 0.65 : 0.32,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    scene.add(shadowPlane);

    // Subtle yellow safety perimeter border painted on floor around machine
    const ringBorderGeo = new THREE.RingGeometry(3.55, 3.66, 48);
    const ringBorderMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringBorder = new THREE.Mesh(ringBorderGeo, ringBorderMat);
    ringBorder.rotation.x = -Math.PI / 2;
    ringBorder.position.y = 0.022;
    scene.add(ringBorder);

    const machineHolder = new THREE.Group();
    const hotspotHolder = new THREE.Group();
    scene.add(machineHolder);
    scene.add(hotspotHolder);

    const refs = {
      scene,
      camera,
      renderer,
      controls,
      floorMat,
      floorTex,
      hemiLight,
      keyLight,
      machineHolder,
      hotspotHolder,
      builtMachine: null as BuiltMachine | null,
      hotspots: [] as HotspotVisual[],
      hitProxies: [] as THREE.Mesh[],
      maxAniso,
      transitioning: false,
      goalPos: new THREE.Vector3(initPreset.position.x, initPreset.position.y, initPreset.position.z),
      goalTarget: new THREE.Vector3(initPreset.target.x, initPreset.target.y, initPreset.target.z),
    };
    sceneRefs.current = refs;

    // Cancel camera preset damping immediately when user manually orbits/zooms
    const onControlStart = () => {
      refs.transitioning = false;
    };
    controls.addEventListener('start', onControlStart);

    // Dedicated hotspot raycaster on layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let downX = 0;
    let downY = 0;
    let lastMoveTs = 0;

    const getHitHotspot = (clientX: number, clientY: number): HotspotVisual | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(refs.hitProxies, false);
      if (hits.length === 0) return null;
      const id = hits[0].object.userData.hotspotId as HotspotId | undefined;
      return refs.hotspots.find((h) => h.id === id) || null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Was an orbit drag, not a click
      const hit = getHitHotspot(e.clientX, e.clientY);
      if (hit) {
        onHotspotClickRef.current(hit.id);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTs < 32) return;
      lastMoveTs = now;

      const hit = getHitHotspot(e.clientX, e.clientY);
      if (hit) {
        canvas.style.cursor = 'pointer';
        hoveredIdRef.current = hit.id;
        _projectVec.copy(hit.group.position).project(camera);
        const rect = canvas.getBoundingClientRect();
        const sx = ((_projectVec.x + 1) / 2) * rect.width;
        const sy = ((-_projectVec.y + 1) / 2) * rect.height;
        setHovered({ id: hit.id, x: sx, y: sy });
      } else {
        if (hoveredIdRef.current !== null) {
          hoveredIdRef.current = null;
          canvas.style.cursor = 'grab';
          setHovered(null);
        }
      }
    };

    const onPointerLeave = () => {
      hoveredIdRef.current = null;
      setHovered(null);
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(220, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Render loop with fence-sync pacing on software WebGL
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      // Update machine procedural kinematics
      refs.builtMachine?.update(dt, elapsed, st);

      // Update pulsing 3D glowing hotspot spheres
      refs.hotspots.forEach((h, idx) => {
        const isDone =
          (h.id === 'power' && st.powerOff) ||
          (h.id === 'loto' && st.lotoLocked) ||
          (h.id === 'hazard' && st.hazardCleared);

        const isNext =
          (h.id === 'power' && !st.powerOff) ||
          (h.id === 'loto' && st.powerOff && !st.lotoLocked) ||
          (h.id === 'hazard' && st.powerOff && st.lotoLocked && !st.hazardCleared);

        const isHovered = hoveredIdRef.current === h.id;

        let colorHex = 0x94a3b8;
        if (isDone) colorHex = 0x10b981;
        else if (isNext) colorHex = 0xf59e0b;
        else if (h.id === 'hazard') colorHex = 0xef4444;
        else colorHex = 0xf59e0b;

        h.coreMat.color.setHex(colorHex);
        h.ringMat.color.setHex(colorHex);
        h.haloMat.color.setHex(colorHex);

        const baseScale = isHovered ? 1.28 : isDone ? 0.72 : isNext ? 1.12 : 0.92;
        const pulse = isDone ? 1.0 : 1 + Math.sin(elapsed * (isNext ? 5.2 : 3.2) + idx) * (isNext ? 0.16 : 0.08);
        h.group.scale.setScalar(baseScale * pulse);

        const haloPhase = (elapsed * (isNext ? 1.35 : 0.8) + idx * 0.33) % 1;
        h.haloMesh.visible = !isDone;
        h.haloMesh.scale.setScalar(1.0 + haloPhase * 1.15);
        h.haloMat.opacity = (1 - haloPhase) * (isNext ? 0.42 : 0.24);

        h.ringMesh.lookAt(camera.position);
      });

      // Smooth damped camera preset transitions
      if (refs.transitioning) {
        _targetCamPos.copy(refs.goalPos);
        _targetControls.copy(refs.goalTarget);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 6.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 6.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 6.2, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetControls.x, 6.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetControls.y, 6.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetControls.z, 6.2, dt);

        if (
          camera.position.distanceToSquared(_targetCamPos) < 0.002 &&
          controls.target.distanceToSquared(_targetControls) < 0.002
        ) {
          refs.transitioning = false;
        }
      }

      // Apply decaying camera micro-shake on unsafe click
      if (shakeEnergyRef.current > 0.003) {
        const s = shakeEnergyRef.current;
        camera.position.x += (Math.random() - 0.5) * s;
        camera.position.y += (Math.random() - 0.5) * s * 0.7;
        shakeEnergyRef.current = THREE.MathUtils.damp(shakeEnergyRef.current, 0, 12, dt);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      refs.builtMachine?.dispose();
      refs.hotspots.forEach((h) => {
        h.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const m = o as THREE.Mesh;
            m.geometry.dispose();
            (m.material as THREE.Material).dispose();
          }
        });
      });
      refs.floorTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      ringBorderGeo.dispose();
      ringBorderMat.dispose();
      envRT.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap 3D machine & hotspots when equipment changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    // Cleanly dispose previous machine
    if (refs.builtMachine) {
      refs.machineHolder.remove(refs.builtMachine.group);
      refs.builtMachine.dispose();
      refs.builtMachine = null;
    }

    // Dispose previous hotspot visuals
    refs.hotspots.forEach((h) => {
      refs.hotspotHolder.remove(h.group);
      h.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        }
      });
    });
    refs.hotspots = [];
    refs.hitProxies = [];
    hoveredIdRef.current = null;
    setHovered(null);

    // Build new procedural 3D machine
    const built = buildProceduralMachine(equipment.id, refs.maxAniso);
    refs.builtMachine = built;
    refs.machineHolder.add(built.group);

    // Build 3 pulsing glowing 3D hotspot spheres directly on the critical parts
    const ids: HotspotId[] = ['power', 'loto', 'hazard'];
    ids.forEach((id) => {
      const cfg = mission.hotspots[id];
      const grp = new THREE.Group();
      grp.position.set(cfg.position.x, cfg.position.y, cfg.position.z);

      const coreMat = new THREE.MeshBasicMaterial({
        color: id === 'hazard' ? 0xef4444 : 0xf59e0b,
        transparent: true,
        opacity: 0.92,
      });
      const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 0.48, 18, 14), coreMat);
      grp.add(coreMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: id === 'hazard' ? 0xef4444 : 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(cfg.radius * 0.66, cfg.radius * 0.82, 28),
        ringMat
      );
      grp.add(ringMesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: id === 'hazard' ? 0xef4444 : 0xf59e0b,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 0.65, 16, 12), haloMat);
      grp.add(haloMesh);

      // Generous invisible raycast proxy on dedicated layer 1
      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(cfg.radius * 1.45, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.layers.set(1);
      hitProxy.userData.hotspotId = id;
      grp.add(hitProxy);

      refs.hotspotHolder.add(grp);
      refs.hitProxies.push(hitProxy);
      refs.hotspots.push({
        id,
        group: grp,
        coreMat,
        ringMesh,
        ringMat,
        haloMesh,
        haloMat,
        hitProxy,
      });
    });

    // Smoothly frame the new machine overview
    const ov = mission.cameraPresets.overview;
    refs.goalPos.set(ov.position.x, ov.position.y, ov.position.z);
    refs.goalTarget.set(ov.target.x, ov.target.y, ov.target.z);
    refs.transitioning = true;
  }, [equipment.id, mission]);

  // Smoothly animate camera when a preset button or checklist target is clicked
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const p = mission.cameraPresets[activePreset];
    refs.goalPos.set(p.position.x, p.position.y, p.position.z);
    refs.goalTarget.set(p.target.x, p.target.y, p.target.z);
    refs.transitioning = true;
  }, [activePreset, presetVersion, mission]);

  // Adapt 3D scene backdrop, fog, floor grid, and lighting live on Dark/Light toggle
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const isDark = theme === 'dark';
    const bgHex = isDark ? 0x0a101d : 0xe9eef5;
    refs.scene.background = new THREE.Color(bgHex);
    refs.scene.fog = new THREE.FogExp2(bgHex, 0.036);

    const newTex = createFloorGridTexture(isDark, refs.maxAniso);
    refs.floorMat.map = newTex;
    refs.floorMat.needsUpdate = true;
    refs.floorTex.dispose();
    refs.floorTex = newTex;

    refs.hemiLight.color.setHex(isDark ? 0xbcd4f5 : 0xf8fafc);
    refs.hemiLight.groundColor.setHex(isDark ? 0x1e293b : 0x94a3b8);
    refs.hemiLight.intensity = isDark ? 0.72 : 0.95;
    refs.keyLight.intensity = isDark ? 2.15 : 2.35;
  }, [theme]);

  const statusMeta = hazardCleared
    ? {
        label: ui.statusSafe,
        icon: ShieldCheck,
        cls: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/50 bg-emerald-50/95 dark:bg-[#0B1120]/90',
      }
    : lotoLocked
    ? {
        label: ui.statusLocked,
        icon: Lock,
        cls: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-white/95 dark:bg-[#0B1120]/90',
      }
    : powerOff
    ? {
        label: ui.statusStopped,
        icon: ZapOff,
        cls: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-white/95 dark:bg-[#0B1120]/90',
      }
    : {
        label: ui.statusRunning,
        icon: ShieldAlert,
        cls: 'text-rose-700 dark:text-rose-300 border-rose-500/50 bg-white/95 dark:bg-[#0B1120]/90',
      };

  const StatusIcon = statusMeta.icon;
  const presets: { id: CameraPresetId; label: string }[] = [
    { id: 'overview', label: ui.presetOverview },
    { id: 'hazard', label: ui.presetHazard },
    { id: 'loto', label: ui.presetLoto },
  ];

  return (
    <div className="relative h-[430px] sm:h-[490px] w-full overflow-hidden bg-[#E9EEF5] dark:bg-[#0A101D] select-none">
      {/* Isolated WebGL Canvas Mount */}
      {webglFailed ? (
        <div className="relative h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-900">
          <EquipmentImage
            equipment={equipment}
            alt={equipment.name[lang]}
            cadLabel={cadLabel}
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="relative z-10 max-w-md space-y-2 bg-[#0B1120]/95 border border-slate-700 rounded-xl p-5">
            <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
            <p className="text-sm font-semibold text-white">{ui.webglFallbackTitle}</p>
            <p className="text-xs text-slate-300">{ui.webglFallbackDesc}</p>
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="h-full w-full" />
      )}

      {/* Red Critical Hazard Flash Vignette (triggers on unsafe hotspot click) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-200 ${
          flashAlarm ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at center, rgba(239,68,68,0.12) 35%, rgba(220,38,38,0.68) 100%)',
          boxShadow: 'inset 0 0 60px rgba(239,68,68,0.85)',
        }}
      />

      {/* Top-Left Compact Status Badge (No backdrop-blur over WebGL, static icon) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2 max-w-[66%]">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[11px] font-mono font-semibold tracking-wide shadow-sm ${statusMeta.cls}`}
        >
          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{statusMeta.label}</span>
        </div>
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white/92 dark:bg-[#0B1120]/88 text-[11px] font-mono text-slate-700 dark:text-slate-300">
          <span>{equipment.modelCode}</span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
          <span className="text-amber-700 dark:text-amber-400">{equipment.lotoCode}</span>
        </div>
      </div>

      {/* Top-Right Compact Timer Readout */}
      <div className="pointer-events-none absolute top-3.5 right-3.5 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-[#0B1120]/90 border border-slate-300/80 dark:border-slate-700 font-mono tabular-nums text-xs shadow-sm">
        <Clock
          className={`w-3.5 h-3.5 ${
            timeLeft <= 15 && !hazardCleared
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        />
        <span className="hidden sm:inline text-slate-500 dark:text-slate-400">{timerLabel}:</span>
        <span
          className={`font-bold text-sm ${
            hazardCleared
              ? 'text-emerald-600 dark:text-emerald-400'
              : timeLeft <= 15
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:
          {String(timeLeft % 60).padStart(2, '0')}
        </span>
      </div>

      {/* Floating 3D Hotspot Hover Tooltip */}
      {hovered && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full px-3 py-1.5 rounded-lg bg-[#0B1120]/95 text-white border border-amber-400/70 text-xs font-medium shadow-md whitespace-nowrap"
          style={{
            left: `${Math.max(120, Math.min(hovered.x, (mountRef.current?.clientWidth || 600) - 120))}px`,
            top: `${Math.max(54, hovered.y - 20)}px`,
          }}
        >
          {mission.hotspots[hovered.id].label[lang]}
        </div>
      )}

      {/* Subtle Orbit Helper Line (fades above dock when expanded) */}
      {!dockCollapsed && (
        <p className="pointer-events-none hidden md:block absolute bottom-[68px] left-1/2 -translate-x-1/2 z-10 text-[11px] font-mono text-slate-600 dark:text-slate-400 bg-white/80 dark:bg-[#0B1120]/75 px-2.5 py-0.5 rounded border border-slate-200/80 dark:border-slate-800/80 whitespace-nowrap">
          {ui.dragHint}
        </p>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Center Viewport Occlusion) */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96%] transition-transform duration-300 ${
          dockCollapsed ? 'bottom-0 translate-y-[calc(100%-30px)]' : 'bottom-3.5 translate-y-0'
        }`}
      >
        {/* Collapse / Expand Chevron Tab */}
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-label={dockCollapsed ? ui.showDock : ui.hideDock}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t-md bg-white/95 dark:bg-[#0B1120]/92 border border-b-0 border-slate-300 dark:border-slate-700 text-[10px] font-mono text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span>{dockCollapsed ? ui.showDock : ui.hideDock}</span>
        </button>

        {/* Horizontal Dock Bar */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-white/95 dark:bg-[#0B1120]/92 border border-slate-300 dark:border-slate-700 shadow-lg overflow-x-auto max-w-full">
          <Camera className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 ml-1.5 mr-0.5 shrink-0 hidden sm:block" />
          {presets.map((p) => {
            const active = p.id === activePreset;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPreset(p.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p.label}
              </button>
            );
          })}

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? ui.soundOn : ui.soundOff}
            aria-label={soundEnabled ? ui.soundOn : ui.soundOff}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            title={ui.resetBtn}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{ui.resetBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
