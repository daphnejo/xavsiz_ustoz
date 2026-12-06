import * as THREE from 'three';

export interface MachineStateSnapshot {
  powerOff: boolean;
  lotoLocked: boolean;
  hazardCleared: boolean;
}

export interface BuiltMachine {
  group: THREE.Group;
  update: (dt: number, elapsed: number, state: MachineStateSnapshot) => void;
  dispose: () => void;
}

interface BreakerHandles {
  group: THREE.Group;
  leverPivot: THREE.Group;
  statusLampMat: THREE.MeshStandardMaterial;
  padlockGroup: THREE.Group;
  update: (dt: number, elapsed: number, state: MachineStateSnapshot) => void;
}

/** Generate high-contrast diagonal safety amber/black hazard stripes */
function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0F172A';
  for (let x = -64; x < canvas.width + 64; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x - 14, canvas.height);
    ctx.lineTo(x - 32, canvas.height);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Generate ribbed rubber conveyor belt texture with subtle dust wear */
function createConveyorBeltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1E242E';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle longitudinal rib lines
  ctx.fillStyle = '#293240';
  for (let y = 0; y < 256; y += 16) {
    ctx.fillRect(0, y, 256, 4);
  }
  // Chevron cleats
  ctx.strokeStyle = '#3B4657';
  ctx.lineWidth = 7;
  for (let x = -32; x < 288; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 22, 128);
    ctx.lineTo(x, 244);
    ctx.stroke();
  }
  // Side safety border edge
  ctx.fillStyle = '#B45309';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 248, 256, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Generate industrial breaker cabinet stencil (400V / LOTO lightning sign) */
function createBreakerLabelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);

  // Yellow warning triangle
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(192, 134);
  ctx.lineTo(64, 134);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Lightning bolt
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(132, 54);
  ctx.lineTo(110, 94);
  ctx.lineTo(126, 94);
  ctx.lineTo(118, 124);
  ctx.lineTo(148, 84);
  ctx.lineTo(131, 84);
  ctx.closePath();
  ctx.fill();

  // Crisp stenciled label
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('400V · LOTO', 128, 184);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ON / OFF', 128, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Generate soft radial floor contact shadow */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.32)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generate crisp industrial floor grid tile texture */
export function createFloorGridTexture(isDark: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isDark ? '#0D1526' : '#E2E8F0';
  ctx.fillRect(0, 0, 512, 512);

  // Fine subgrid
  ctx.strokeStyle = isDark ? 'rgba(51, 65, 85, 0.35)' : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  // Major grid
  ctx.strokeStyle = isDark ? 'rgba(71, 85, 105, 0.55)' : 'rgba(100, 116, 139, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Shared industrial electrical disconnect box + animated lever + 3D red LOTO padlock */
function buildBreakerBox(
  x: number,
  y: number,
  z: number,
  facingAngleY: number,
  maxAniso: number,
  texturesToDispose: THREE.Texture[]
): BreakerHandles {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = facingAngleY;

  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.42 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.48 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.32 });
  const labelTex = createBreakerLabelTexture(maxAniso);
  texturesToDispose.push(labelTex);
  const faceMat = new THREE.MeshStandardMaterial({ map: labelTex, metalness: 0.25, roughness: 0.55 });

  // Grounded pedestal post
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.42), trimMat);
  basePlate.position.y = 0.03;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, y - 0.35, 12), postMat);
  post.position.y = (y - 0.35) / 2 + 0.03;
  post.castShadow = true;
  root.add(post);

  // Main NEMA steel cabinet
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.36), boxMat);
  cabinet.position.y = y;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  root.add(cabinet);

  // Front decal plate
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), faceMat);
  decal.position.set(0, y + 0.08, 0.184);
  root.add(decal);

  // Status beacon lamp on top of cabinet
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 14), trimMat);
  lampBase.position.set(0, y + 0.49, 0);
  root.add(lampBase);

  const statusLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.0,
    roughness: 0.2,
    metalness: 0.1,
  });
  const lampDome = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), statusLampMat);
  lampDome.position.set(0, y + 0.54, 0);
  root.add(lampDome);

  // Animated main breaker switch lever (right front side)
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.18, y + 0.24, 0.2);
  const leverArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.32, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.35, roughness: 0.35 })
  );
  leverArm.position.y = 0.14;
  leverPivot.add(leverArm);
  const leverGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, metalness: 0.1 })
  );
  leverGrip.rotation.z = Math.PI / 2;
  leverGrip.position.set(0.04, 0.28, 0);
  leverPivot.add(leverGrip);
  leverPivot.rotation.x = -0.55; // UP = ON
  root.add(leverPivot);

  // Steel LOTO lock hasp bracket (lower front)
  const hasp = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.014, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 })
  );
  hasp.position.set(0, y - 0.28, 0.2);
  hasp.rotation.y = Math.PI / 2;
  root.add(hasp);

  // 3D RED LOTO PADLOCK (hidden until lotoLocked === true, drops smoothly into place)
  const padlockGroup = new THREE.Group();
  padlockGroup.position.set(0, y - 0.38, 0.24);
  padlockGroup.visible = false;
  padlockGroup.scale.setScalar(0.01);

  const lockBodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    metalness: 0.28,
    roughness: 0.32,
  });
  const shackleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.16,
  });

  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.1), lockBodyMat);
  lockBody.position.y = -0.1;
  lockBody.castShadow = true;
  padlockGroup.add(lockBody);

  // Amber stripe band on lock body
  const lockBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.226, 0.055, 0.106),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 })
  );
  lockBand.position.y = -0.1;
  padlockGroup.add(lockBand);

  // Curved steel U-shackle
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 10, 20, Math.PI), shackleMat);
  shackle.position.y = 0.02;
  padlockGroup.add(shackle);

  // Hanging LOTO warning tag
  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.65, metalness: 0.0 })
  );
  tag.position.set(0.12, -0.28, 0.04);
  tag.rotation.z = 0.22;
  padlockGroup.add(tag);

  const tagStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.142, 0.06, 0.018),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
  );
  tagStripe.position.set(0.12, -0.22, 0.04);
  tagStripe.rotation.z = 0.22;
  padlockGroup.add(tagStripe);

  root.add(padlockGroup);

  let currentScale = 0.01;
  const update = (dt: number, elapsed: number, state: MachineStateSnapshot) => {
    const targetLeverX = state.powerOff ? 0.65 : -0.55;
    leverPivot.rotation.x = THREE.MathUtils.damp(leverPivot.rotation.x, targetLeverX, 9, dt);

    if (state.lotoLocked) {
      statusLampMat.color.setHex(0x10b981);
      statusLampMat.emissive.setHex(0x10b981);
      statusLampMat.emissiveIntensity = 1.1;
    } else if (state.powerOff) {
      statusLampMat.color.setHex(0x475569);
      statusLampMat.emissive.setHex(0x1e293b);
      statusLampMat.emissiveIntensity = 0.15;
    } else {
      statusLampMat.color.setHex(0xef4444);
      statusLampMat.emissive.setHex(0xef4444);
      statusLampMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 7) * 0.6;
    }

    if (state.lotoLocked) {
      padlockGroup.visible = true;
      currentScale = THREE.MathUtils.damp(currentScale, 1.0, 12, dt);
      padlockGroup.scale.setScalar(currentScale);
      padlockGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.03;
    } else {
      currentScale = THREE.MathUtils.damp(currentScale, 0.01, 14, dt);
      padlockGroup.scale.setScalar(currentScale);
      if (currentScale < 0.03) padlockGroup.visible = false;
    }
  };

  return { group: root, leverPivot, statusLampMat, padlockGroup, update };
}

/** Shared helper to create glowing jammed ore rock cluster */
function buildJammedOreCluster(): {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf97316,
    emissiveIntensity: 0.95,
    roughness: 0.85,
    metalness: 0.15,
  });

  const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), material);
  mainRock.scale.set(1.25, 0.88, 1.0);
  mainRock.rotation.set(0.4, 0.7, 0.2);
  mainRock.castShadow = true;
  group.add(mainRock);

  const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), material);
  sub1.position.set(0.32, -0.06, 0.16);
  sub1.rotation.set(1.1, 0.3, 0.5);
  group.add(sub1);

  const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), material);
  sub2.position.set(-0.3, 0.08, -0.14);
  sub2.rotation.set(0.2, 1.4, 0.8);
  group.add(sub2);

  return { group, material };
}

/** Cleanly dispose all geometries, materials, and textures in a subtree */
export function disposeObject3D(root: THREE.Object3D, extraTextures: THREE.Texture[] = []): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
  extraTextures.forEach((t) => t.dispose());
}

function makePalette(maxAniso: number, textures: THREE.Texture[]) {
  const hazardTex = createHazardStripeTexture(maxAniso);
  textures.push(hazardTex);
  return {
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.36 }),
    castIron: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.52 }),
    brushedSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 }),
    safetyAmber: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.32, roughness: 0.42 }),
    industrialBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.4 }),
    emeraldSafe: new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.4, roughness: 0.38 }),
    hazardStripe: new THREE.MeshStandardMaterial({ map: hazardTex, metalness: 0.15, roughness: 0.55 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.05, roughness: 0.88 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.05, roughness: 0.92 }),
  };
}

/** 1. JAW CRUSHER (SMD-110) */
function buildJawCrusher(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  // Concrete & steel foundation skid
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.8), p.darkSteel);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.14, 0.08), p.hazardStripe);
  bumperF.position.set(0, 0.12, 1.42);
  group.add(bumperF);
  const bumperB = bumperF.clone();
  bumperB.position.z = -1.42;
  group.add(bumperB);

  // Heavy side frame plates with gusset ribs
  [-1.05, 1.05].forEach((sx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.25, 2.05), p.castIron);
    wall.position.set(sx, 1.36, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Side reinforcing vertical ribs
    [-0.65, 0, 0.65].forEach((rz) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.0, 0.14), p.darkSteel);
      rib.position.set(sx, 1.32, rz);
      rib.castShadow = true;
      group.add(rib);
    });
  });

  // Fixed rear jaw plate (vertical with manganese ribs)
  const fixedJaw = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.95, 0.24), p.darkSteel);
  fixedJaw.position.set(0, 1.42, -0.78);
  fixedJaw.castShadow = true;
  group.add(fixedJaw);

  // Front fixed discharge apron
  const frontBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.22), p.safetyAmber);
  frontBar.position.set(0, 0.62, 0.85);
  frontBar.castShadow = true;
  group.add(frontBar);

  // MOVING OSCILLATING HEAVY STEEL CRUSHING JAW (pitman)
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 2.15, 0.56);
  const swingPlate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.85, 0.28), p.safetyAmber);
  swingPlate.position.set(0, -0.82, -0.12);
  swingPlate.rotation.x = 0.24;
  swingPlate.castShadow = true;
  jawPivot.add(swingPlate);

  // Ribbed manganese steel teeth on inner face of moving jaw
  for (let i = -3; i <= 3; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.68, 0.12), p.brushedSteel);
    tooth.position.set(i * 0.23, -0.8, -0.28);
    tooth.rotation.x = 0.24;
    jawPivot.add(tooth);
  }
  group.add(jawPivot);

  // Flared top feed hopper (4 angled walls)
  const hopperGroup = new THREE.Group();
  hopperGroup.position.y = 2.75;
  const sideHopL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 2.2), p.safetyAmber);
  sideHopL.position.set(-1.18, 0, 0);
  sideHopL.rotation.z = 0.28;
  sideHopL.castShadow = true;
  hopperGroup.add(sideHopL);

  const sideHopR = sideHopL.clone();
  sideHopR.position.x = 1.18;
  sideHopR.rotation.z = -0.28;
  hopperGroup.add(sideHopR);

  const backHop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.82, 0.14), p.safetyAmber);
  backHop.position.set(0, 0, -1.06);
  backHop.rotation.x = -0.26;
  backHop.castShadow = true;
  hopperGroup.add(backHop);

  const frontHop = backHop.clone();
  frontHop.position.z = 1.06;
  frontHop.rotation.x = 0.26;
  hopperGroup.add(frontHop);
  group.add(hopperGroup);

  // Eccentric drive shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.05, 16), p.chrome);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0, 2.08, 0.42);
  shaft.castShadow = true;
  group.add(shaft);

  // Dual spoked spinning flywheel pulleys
  const flywheels: THREE.Group[] = [];
  [-1.42, 1.42].forEach((fx) => {
    const fw = new THREE.Group();
    fw.position.set(fx, 2.08, 0.42);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.13, 14, 32), p.darkSteel);
    rim.rotation.y = Math.PI / 2;
    rim.castShadow = true;
    fw.add(rim);

    const innerBand = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 24, 1, true), p.safetyAmber);
    innerBand.rotation.z = Math.PI / 2;
    fw.add(innerBand);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16), p.brushedSteel);
    hub.rotation.z = Math.PI / 2;
    fw.add(hub);

    for (let s = 0; s < 6; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.11), p.castIron);
      spoke.rotation.x = (s * Math.PI) / 3;
      fw.add(spoke);
    }
    group.add(fw);
    flywheels.push(fw);
  });

  // Rear electric drive motor + belt guard
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.98, 20), p.industrialBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(-0.55, 0.72, -1.62);
  motor.castShadow = true;
  group.add(motor);
  const motorBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.8), p.darkSteel);
  motorBase.position.set(-0.55, 0.24, -1.62);
  group.add(motorBase);

  // Glowing jammed ore rock inside hopper
  const ore = buildJammedOreCluster();
  ore.group.position.set(0, 2.72, 0);
  group.add(ore.group);

  // Side electrical breaker cabinet + 3D LOTO padlock
  const breaker = buildBreakerBox(2.12, 1.44, 0.15, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;
  let jawPhase = 0;
  let oreScale = 1.0;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 2.8, dt);
      jawPhase += dt * speed * 7.5;

      flywheels.forEach((fw) => {
        fw.rotation.x += dt * speed * 4.8;
      });
      jawPivot.rotation.x = Math.sin(jawPhase) * 0.14 * speed;

      if (state.hazardCleared) {
        oreScale = THREE.MathUtils.damp(oreScale, 0.001, 8, dt);
        ore.group.scale.setScalar(oreScale);
        ore.group.position.y = THREE.MathUtils.damp(ore.group.position.y, 3.8, 5, dt);
        if (oreScale < 0.02) ore.group.visible = false;
      } else {
        ore.group.visible = true;
        oreScale = THREE.MathUtils.damp(oreScale, 1.0, 10, dt);
        ore.group.scale.setScalar(oreScale);
        ore.group.position.y = 2.72 + Math.sin(jawPhase * 2) * 0.025 * speed;
        ore.material.emissiveIntensity = 0.75 + Math.sin(elapsed * 4.5) * 0.35;
      }

      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** 2. BELT CONVEYOR (1200mm) */
function buildBeltConveyor(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  const beltTex = createConveyorBeltTexture(maxAniso);
  textures.push(beltTex);
  const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.82, metalness: 0.08 });

  // Support H-legs along X
  [-2.5, -0.8, 0.9, 2.4].forEach((lx) => {
    const legH = 1.32;
    [-0.68, 0.68].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, legH, 0.14), p.darkSteel);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.48), p.castIron);
    cross.position.set(lx, 0.45, 0);
    group.add(cross);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.62), p.darkSteel);
    foot.position.set(lx, 0.03, 0);
    foot.receiveShadow = true;
    group.add(foot);
  });

  // Main side longitudinal stringer beams
  [-0.72, 0.72].forEach((sz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.12), p.safetyAmber);
    beam.position.set(0, 1.38, sz);
    beam.castShadow = true;
    group.add(beam);
  });

  // Rotating steel rollers + head/tail drums
  const rollers: THREE.Mesh[] = [];
  for (let i = -2.4; i <= 2.41; i += 0.8) {
    const isEnd = Math.abs(i) > 2.1;
    const r = new THREE.Mesh(
      new THREE.CylinderGeometry(isEnd ? 0.24 : 0.12, isEnd ? 0.24 : 0.12, 1.34, 18),
      isEnd ? p.brushedSteel : p.castIron
    );
    r.rotation.x = Math.PI / 2;
    r.position.set(i, isEnd ? 1.42 : 1.46, 0);
    r.castShadow = true;
    group.add(r);
    rollers.push(r);
  }

  // Conveyor belt top & bottom runs
  const beltTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.08, 1.24), beltMat);
  beltTop.position.set(0, 1.62, 0);
  beltTop.castShadow = true;
  beltTop.receiveShadow = true;
  group.add(beltTop);

  const beltBot = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 1.2), p.rubber);
  beltBot.position.set(0, 1.24, 0);
  group.add(beltBot);

  // Moving ore nuggets carried along belt
  const oreMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, metalness: 0.2 });
  const movingOres: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const nugget = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (i % 2) * 0.04, 0), oreMat);
    nugget.position.set(-2.1 + i * 0.82, 1.74, ((i % 3) - 1) * 0.24);
    nugget.castShadow = true;
    group.add(nugget);
    movingOres.push(nugget);
  }

  // Drive motor & gearbox unit on right side
  const driveBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.54), p.darkSteel);
  driveBox.position.set(2.4, 1.38, -1.08);
  driveBox.castShadow = true;
  group.add(driveBox);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.78, 18), p.industrialBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(1.7, 1.38, -1.1);
  motor.castShadow = true;
  group.add(motor);

  // Yellow emergency pull-cord wire along front rail
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
  );
  cord.rotation.z = Math.PI / 2;
  cord.position.set(0, 1.68, 0.84);
  group.add(cord);

  // Hazard jammed ore rock at nip point
  const jam = buildJammedOreCluster();
  jam.group.scale.setScalar(0.88);
  jam.group.position.set(-0.9, 1.82, 0);
  group.add(jam.group);

  // Nip-point yellow/black warning guard plate
  const nipGuard = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.48), p.hazardStripe);
  nipGuard.position.set(-2.62, 1.44, 0);
  group.add(nipGuard);

  // Side breaker & LOTO lock point
  const breaker = buildBreakerBox(2.35, 1.28, 0.98, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;
  let jamScale = 0.88;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 2.8, dt);
      beltTex.offset.x -= dt * speed * 1.15;
      rollers.forEach((r) => {
        r.rotation.y -= dt * speed * 4.5;
      });
      movingOres.forEach((n) => {
        n.position.x += dt * speed * 1.5;
        if (n.position.x > 2.25) n.position.x = -2.25;
      });

      if (state.hazardCleared) {
        jamScale = THREE.MathUtils.damp(jamScale, 0.001, 8, dt);
        jam.group.scale.setScalar(jamScale);
        jam.group.position.y = THREE.MathUtils.damp(jam.group.position.y, 2.7, 5, dt);
        if (jamScale < 0.02) jam.group.visible = false;
      } else {
        jam.group.visible = true;
        jamScale = THREE.MathUtils.damp(jamScale, 0.88, 10, dt);
        jam.group.scale.setScalar(jamScale);
        jam.group.position.y = 1.82 + Math.sin(elapsed * 14) * 0.015 * speed;
        jam.material.emissiveIntensity = 0.75 + Math.sin(elapsed * 4.5) * 0.35;
      }

      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** 3. BALL MILL (MShR) */
function buildBallMill(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  // Concrete foundation baseplate
  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 3.2), p.concrete);
  slab.position.y = 0.11;
  slab.receiveShadow = true;
  group.add(slab);

  // Twin trunnion bearing pedestals
  [-2.05, 2.05].forEach((px) => {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.55, 1.5), p.castIron);
    ped.position.set(px, 0.98, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.72, 20, 1, false, 0, Math.PI), p.safetyAmber);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.x = -Math.PI / 2;
    cap.position.set(px, 1.75, 0);
    group.add(cap);
  });

  // Rotating horizontal cylindrical drum assembly
  const drumGroup = new THREE.Group();
  drumGroup.position.set(0, 1.8, 0);

  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 3.15, 32), p.castIron);
  drumBody.rotation.z = Math.PI / 2;
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  drumGroup.add(drumBody);

  // End cones & trunnion journals
  [-1.72, 1.72].forEach((ex) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.16, 0.38, 28), p.darkSteel);
    cone.rotation.z = ex < 0 ? Math.PI / 2 : -Math.PI / 2;
    cone.position.x = ex;
    drumGroup.add(cone);
  });
  const journal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 4.75, 22), p.brushedSteel);
  journal.rotation.z = Math.PI / 2;
  drumGroup.add(journal);

  // External bolt/lifter ribs around drum
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.08, 0.1), p.safetyAmber);
    rib.position.set(0, Math.cos(a) * 1.19, Math.sin(a) * 1.19);
    rib.rotation.x = a;
    drumGroup.add(rib);
  }

  // Perimeter ring gear + teeth
  const ringGear = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.14, 10, 36), p.brushedSteel);
  ringGear.rotation.y = Math.PI / 2;
  ringGear.position.x = 1.22;
  drumGroup.add(ringGear);

  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.09), p.chrome);
    tooth.position.set(1.22, Math.cos(a) * 1.48, Math.sin(a) * 1.48);
    tooth.rotation.x = a;
    drumGroup.add(tooth);
  }

  // Maintenance hatch with hinge pivot
  const hatchPivot = new THREE.Group();
  hatchPivot.position.set(0, 1.2, -0.25);
  const hatchMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.38,
  });
  const hatchLid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.56), hatchMat);
  hatchLid.position.set(0, 0.05, 0.28);
  hatchLid.castShadow = true;
  hatchPivot.add(hatchLid);
  drumGroup.add(hatchPivot);

  group.add(drumGroup);

  // Pinion drive gear + rear electric motor
  const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 16), p.chrome);
  pinion.rotation.z = Math.PI / 2;
  pinion.position.set(1.22, 0.95, -1.45);
  group.add(pinion);

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.05, 20), p.industrialBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0.3, 0.95, -1.45);
  motor.castShadow = true;
  group.add(motor);

  // Hazard stripe floor curb
  const curb = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.1, 0.1), p.hazardStripe);
  curb.position.set(0, 0.14, 1.62);
  group.add(curb);

  // Breaker & LOTO lock point
  const breaker = buildBreakerBox(2.95, 1.38, 1.05, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 2.2, dt);
      if (!state.powerOff || speed > 0.03) {
        drumGroup.rotation.x += dt * speed * 1.4;
      } else {
        // Gently index the hatch toward the top for safe inspection once stopped
        const norm = ((drumGroup.rotation.x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const shortest = norm > Math.PI ? norm - Math.PI * 2 : norm;
        drumGroup.rotation.x = THREE.MathUtils.damp(drumGroup.rotation.x, drumGroup.rotation.x - shortest, 3.5, dt);
      }
      pinion.rotation.x -= dt * speed * 5.2;

      const targetHatchOpen = state.hazardCleared ? -1.35 : 0;
      hatchPivot.rotation.x = THREE.MathUtils.damp(hatchPivot.rotation.x, targetHatchOpen, 6, dt);
      hatchMat.emissive.setHex(state.hazardCleared ? 0x10b981 : 0xf97316);
      hatchMat.emissiveIntensity = state.hazardCleared ? 0.35 : 0.4 + Math.sin(elapsed * 4) * 0.3;

      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** 4. FLOTATION CELL (FMR-63) */
function buildFlotationCell(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  // Twin steel reagent tanks
  [-0.95, 0.95].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.0, 2.1), p.castIron);
    tank.position.set(tx, 1.0, 0);
    tank.castShadow = true;
    tank.receiveShadow = true;
    group.add(tank);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 2.22), p.safetyAmber);
    rim.position.set(tx, 2.02, 0);
    group.add(rim);
  });

  // Top motor bridge + dual agitator drives
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 0.52), p.darkSteel);
  bridge.position.set(0, 2.88, 0);
  bridge.castShadow = true;
  group.add(bridge);

  const shafts: THREE.Group[] = [];
  [-0.95, 0.95].forEach((tx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), p.darkSteel);
    col.position.set(tx < 0 ? -1.78 : 1.78, 2.45, 0);
    group.add(col);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 18), p.industrialBlue);
    motor.position.set(tx, 3.26, 0);
    motor.castShadow = true;
    group.add(motor);

    const shaftGrp = new THREE.Group();
    shaftGrp.position.set(tx, 2.45, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 12), p.chrome);
    shaftGrp.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.14), p.brushedSteel);
    blade.position.y = -0.35;
    shaftGrp.add(blade);
    group.add(shaftGrp);
    shafts.push(shaftGrp);
  });

  // Reagent froth liquid plane + animated glowing overflow bubbles
  const frothMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    emissive: 0x115e59,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.1,
  });
  const froth = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.08, 1.92), frothMat);
  froth.position.set(0, 2.06, 0);
  group.add(froth);

  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf97316,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.05, 12, 10), bubbleMat);
    b.position.set(-1.1 + (i % 4) * 0.36, 2.18, (Math.floor(i / 4) - 0.5) * 0.55);
    group.add(b);
    bubbles.push(b);
  }

  // Side hazard stripe base skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.16, 2.14), p.hazardStripe);
  skirt.position.set(0, 0.08, 0);
  group.add(skirt);

  // Breaker box & LOTO lock point
  const breaker = buildBreakerBox(2.45, 1.4, 0.52, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 2.6, dt);
      shafts.forEach((s, idx) => {
        s.rotation.y += dt * speed * (idx === 0 ? 6.5 : -6.5);
      });
      bubbles.forEach((b, i) => {
        const targetScale = state.hazardCleared ? 0.01 : 0.85 + Math.sin(elapsed * 4 + i) * 0.25 * (0.4 + speed * 0.6);
        b.scale.setScalar(THREE.MathUtils.damp(b.scale.x, targetScale, 7, dt));
        b.position.y = 2.15 + Math.abs(Math.sin(elapsed * 3.2 + i * 0.8)) * 0.16 * (state.hazardCleared ? 0 : 1);
      });
      frothMat.color.setHex(state.hazardCleared ? 0x059669 : 0x0d9488);
      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** 5. SLURRY PUMP (GRAT) */
function buildSlurryPump(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  // Heavy welded skid base
  const skid = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.24, 1.7), p.darkSteel);
  skid.position.y = 0.12;
  skid.castShadow = true;
  skid.receiveShadow = true;
  group.add(skid);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.12, 0.06), p.hazardStripe);
  stripe.position.set(0, 0.12, 0.86);
  group.add(stripe);

  // Volute centrifugal casing
  const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.56, 26), p.safetyAmber);
  volute.rotation.z = Math.PI / 2;
  volute.position.set(-0.95, 1.15, 0);
  volute.castShadow = true;
  group.add(volute);

  // Perimeter casing bolts
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.64, 8), p.chrome);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(-0.95, 1.15 + Math.cos(a) * 0.74, Math.sin(a) * 0.74);
    group.add(bolt);
  }

  // Horizontal suction pipe
  const suction = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 18), p.castIron);
  suction.rotation.z = Math.PI / 2;
  suction.position.set(-1.62, 1.15, 0);
  group.add(suction);

  // Vertical discharge pipe & flange
  const discharge = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 18), p.castIron);
  discharge.position.set(-0.95, 2.05, 0);
  discharge.castShadow = true;
  group.add(discharge);

  const flangeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.6,
    metalness: 0.6,
    roughness: 0.35,
  });
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.12, 20), flangeMat);
  flange.position.set(-0.95, 2.18, 0);
  group.add(flange);

  // Pressurized leak spray plume
  const sprayMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.85,
  });
  const sprayGroup = new THREE.Group();
  sprayGroup.position.set(-0.95, 2.2, 0.35);
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), sprayMat);
    drop.position.set((i - 2.5) * 0.08, (i % 2) * 0.1, i * 0.14);
    sprayGroup.add(drop);
  }
  group.add(sprayGroup);

  // Electric drive motor + spinning coupling shaft
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 22), p.industrialBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0.85, 1.05, 0);
  motor.castShadow = true;
  group.add(motor);

  const coupling = new THREE.Group();
  coupling.position.set(-0.18, 1.05, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 14), p.chrome);
  shaft.rotation.z = Math.PI / 2;
  coupling.add(shaft);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.1), p.safetyAmber);
  coupling.add(key);
  group.add(coupling);

  // Breaker box & LOTO lock point
  const breaker = buildBreakerBox(2.35, 1.3, 0.66, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 3.0, dt);
      coupling.rotation.x += dt * speed * 12;

      const leakActive = !state.powerOff && !state.hazardCleared;
      sprayGroup.visible = leakActive || sprayGroup.scale.z > 0.05;
      sprayGroup.scale.z = THREE.MathUtils.damp(sprayGroup.scale.z, leakActive ? 1.0 : 0.01, 6, dt);
      sprayGroup.children.forEach((c, idx) => {
        c.position.z = ((elapsed * 2.5 + idx * 0.22) % 0.95);
        c.position.y = Math.sin(c.position.z * 3) * 0.12;
      });

      if (state.hazardCleared) {
        flangeMat.color.setHex(0x10b981);
        flangeMat.emissive.setHex(0x047857);
        flangeMat.emissiveIntensity = 0.4;
      } else {
        flangeMat.color.setHex(0xdc2626);
        flangeMat.emissive.setHex(0xef4444);
        flangeMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 5) * 0.35;
      }

      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** 6. OVERHEAD CRANE (50t) */
function buildOverheadCrane(maxAniso: number): BuiltMachine {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const p = makePalette(maxAniso, textures);

  // 4 steel gantry columns
  [-2.6, 2.6].forEach((cx) => {
    [-1.4, 1.4].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.9, 0.28), p.castIron);
      col.position.set(cx, 1.95, cz);
      col.castShadow = true;
      group.add(col);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.55), p.darkSteel);
      foot.position.set(cx, 0.05, cz);
      group.add(foot);
    });
    // Runway rail connecting front/back columns
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 3.2), p.darkSteel);
    rail.position.set(cx, 3.95, 0);
    group.add(rail);
  });

  // Dual safety-amber bridge girders
  [-0.55, 0.55].forEach((gz) => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.44, 0.28), p.safetyAmber);
    girder.position.set(0, 4.25, gz);
    girder.castShadow = true;
    group.add(girder);
  });

  // Trolley winch carriage + swaying suspended 50t load
  const trolley = new THREE.Group();
  trolley.position.set(0, 4.5, 0);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 1.38), p.darkSteel);
  frame.castShadow = true;
  trolley.add(frame);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 18), p.brushedSteel);
  drum.rotation.x = Math.PI / 2;
  drum.position.y = 0.22;
  trolley.add(drum);

  const swayPivot = new THREE.Group();
  swayPivot.position.set(0, -0.1, 0);

  // Dual steel cables
  [-0.22, 0.22].forEach((cx) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.35, 8), p.chrome);
    cable.position.set(cx, -1.2, 0);
    swayPivot.add(cable);
  });

  // Hook block
  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.28), p.hazardStripe);
  hookBlock.position.set(0, -2.35, 0);
  hookBlock.castShadow = true;
  swayPivot.add(hookBlock);

  // Suspended heavy steel billet/load with glowing misaligned sling
  const load = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.58, 0.78), p.castIron);
  load.position.set(0, -2.98, 0);
  load.castShadow = true;
  swayPivot.add(load);

  const slingMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 0.9,
    roughness: 0.45,
  });
  const sling = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 20), slingMat);
  sling.position.set(0.32, -2.78, 0);
  sling.rotation.y = Math.PI / 2;
  swayPivot.add(sling);

  trolley.add(swayPivot);
  group.add(trolley);

  // Main disconnect breaker box on front-right column
  const breaker = buildBreakerBox(2.85, 1.42, 0.86, 0.0, maxAniso, textures);
  group.add(breaker.group);

  let speed = 1.0;

  return {
    group,
    update: (dt, elapsed, state) => {
      speed = THREE.MathUtils.damp(speed, state.powerOff ? 0 : 1, 2.6, dt);
      trolley.position.x = THREE.MathUtils.damp(
        trolley.position.x,
        state.powerOff ? 0 : Math.sin(elapsed * 0.75) * 0.85,
        2.4,
        dt
      );
      drum.rotation.z += dt * speed * 1.6;
      swayPivot.rotation.z = THREE.MathUtils.damp(
        swayPivot.rotation.z,
        state.powerOff ? 0 : Math.sin(elapsed * 1.8) * 0.08,
        3.0,
        dt
      );
      // Lower load slightly & level it once secured
      load.rotation.z = THREE.MathUtils.damp(load.rotation.z, state.hazardCleared ? 0 : 0.14, 5, dt);
      sling.position.x = THREE.MathUtils.damp(sling.position.x, state.hazardCleared ? 0 : 0.32, 5, dt);
      slingMat.color.setHex(state.hazardCleared ? 0x10b981 : 0xf97316);
      slingMat.emissive.setHex(state.hazardCleared ? 0x059669 : 0xf97316);
      slingMat.emissiveIntensity = state.hazardCleared ? 0.35 : 0.65 + Math.sin(elapsed * 4.5) * 0.35;

      breaker.update(dt, elapsed, state);
    },
    dispose: () => disposeObject3D(group, textures),
  };
}

/** Factory resolving any catalog or AI-extracted equipment ID to a procedural 3D machine */
export function buildProceduralMachine(equipmentId: string, maxAniso: number): BuiltMachine {
  switch (equipmentId) {
    case 'eq_belt_conveyor':
      return buildBeltConveyor(maxAniso);
    case 'eq_ball_mill':
      return buildBallMill(maxAniso);
    case 'eq_flotation_cell':
      return buildFlotationCell(maxAniso);
    case 'eq_slurry_pump':
      return buildSlurryPump(maxAniso);
    case 'eq_overhead_crane':
      return buildOverheadCrane(maxAniso);
    case 'eq_jaw_crusher':
    default:
      return buildJawCrusher(maxAniso);
  }
}
