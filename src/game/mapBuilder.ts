import * as THREE from 'three';
import {
  createAdobeTexture,
  createBaseplateGridTexture,
  createBumpNoiseTexture,
  createCalibrationWallTexture,
  createCheckerTileTexture,
  createCityWindowTexture,
  createConcreteTexture,
  createCorrugatedMetalTexture,
  createDistanceFloorTexture,
  createGodRayTexture,
  createGrassTexture,
  createHazardStripeTexture,
  createSandTexture,
  createSignTexture,
  createSkyDomeTexture,
  createSubwayTileTexture,
  createTargetTexture,
  createWoodPlankTexture,
} from './textures';
import type { AABBCollider } from './ragdoll';
import type { MapId } from './types';

export interface SteelTarget {
  mesh: THREE.Mesh;
  pivot: THREE.Group;
  hitTimer: number;
  baseX: number;
  moveAmp: number;
  moveSpeed: number;
  phase: number;
  points: number;
}

export interface BuiltMap {
  group: THREE.Group;
  colliders: AABBCollider[];
  shootableMeshes: THREE.Mesh[];
  steelTargets: SteelTarget[];
  dummySpawns: { pos: THREE.Vector3; yaw: number }[];
  playerSpawn: THREE.Vector3;
  playerYaw: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  textures: THREE.Texture[];
}

function makeBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  colliders: AABBCollider[],
  shootables: THREE.Mesh[],
  options?: { collide?: boolean; shadow?: boolean; receive?: boolean; shootable?: boolean }
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = options?.shadow ?? true;
  m.receiveShadow = options?.receive ?? true;
  parent.add(m);
  if (options?.shootable !== false) {
    shootables.push(m);
  }
  if (options?.collide !== false) {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  }
  return m;
}

function std(
  color: string | number,
  roughness = 0.78,
  metalness = 0.08,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
    flatShading: true,
  });
}

function addSkyDome(
  group: THREE.Group,
  textures: THREE.Texture[],
  topHex: string,
  midHex: string,
  horizonHex: string,
  sunColor?: string,
  rotY = 0
): void {
  const skyTex = createSkyDomeTexture(topHex, midHex, horizonHex, sunColor);
  textures.push(skyTex);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(155, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  dome.rotation.y = rotY;
  group.add(dome);
}

function addGodRay(
  group: THREE.Group,
  textures: THREE.Texture[],
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  colorRgb = '255, 214, 140',
  opacity = 0.55
): void {
  const rayTex = createGodRayTexture(colorRgb);
  textures.push(rayTex);
  const mat = new THREE.MeshBasicMaterial({
    map: rayTex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, rotY, rotZ);
  group.add(mesh);
}

function addPalmTree(
  group: THREE.Group,
  x: number,
  z: number,
  colliders: AABBCollider[],
  shootables: THREE.Mesh[]
): void {
  // Terracotta stepped planter + soil
  makeBox(group, 1.9, 0.25, 1.9, x, 0.125, z, std('#6a402b', 0.85, 0.04), colliders, shootables);
  makeBox(group, 1.65, 0.85, 1.65, x, 0.55, z, std('#8d5438', 0.8, 0.04), colliders, shootables);
  makeBox(group, 1.95, 0.18, 1.95, x, 0.98, z, std('#9c6042', 0.78, 0.04), colliders, shootables, { collide: false });
  makeBox(group, 1.45, 0.08, 1.45, x, 0.99, z, std('#3a2a1e', 0.96, 0.02), colliders, shootables, { collide: false });

  // Segmented slightly curved trunk
  const trunkMat = std('#6f5239', 0.9, 0.03);
  for (let i = 0; i < 5; i++) {
    const rBot = 0.24 - i * 0.022;
    const rTop = 0.22 - i * 0.022;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.72, 7), trunkMat);
    seg.position.set(x + Math.sin(i * 0.35) * 0.14, 1.3 + i * 0.65, z + Math.cos(i * 0.3) * 0.08);
    seg.rotation.z = -0.05 + i * 0.015;
    seg.castShadow = true;
    group.add(seg);
  }

  // Multi-frond palm crown
  const crownX = x + Math.sin(4 * 0.35) * 0.14;
  const crownY = 4.35;
  const crownZ = z + Math.cos(4 * 0.3) * 0.08;
  const frondMatA = std('#2f6e3a', 0.68, 0.04);
  const frondMatB = std('#418548', 0.62, 0.05);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(crownX, crownY, crownZ);
    pivot.rotation.y = ang;
    pivot.rotation.z = 0.58 + (i % 3) * 0.18;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.06, 0.44), i % 2 === 0 ? frondMatA : frondMatB);
    leaf.position.set(1.05, 0, 0);
    leaf.castShadow = true;
    pivot.add(leaf);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 4), i % 2 === 0 ? frondMatB : frondMatA);
    tip.rotation.z = -Math.PI / 2 - 0.35;
    tip.position.set(2.38, -0.18, 0);
    pivot.add(tip);
    group.add(pivot);
  }
}

function addSlattedBench(
  group: THREE.Group,
  x: number,
  z: number,
  horizontal: boolean,
  woodMat: THREE.Material,
  metalMat: THREE.Material,
  colliders: AABBCollider[],
  shootables: THREE.Mesh[]
): void {
  const len = 3.4;
  const wid = 0.92;
  makeBox(
    group,
    horizontal ? len : wid,
    0.55,
    horizontal ? wid : len,
    x,
    0.275,
    z,
    woodMat,
    colliders,
    shootables,
    { shadow: false, receive: false, shootable: false }
  );
  // Dark steel leg frames
  for (const s of [-1.25, 1.25]) {
    makeBox(
      group,
      horizontal ? 0.12 : wid + 0.04,
      0.48,
      horizontal ? wid + 0.04 : 0.12,
      horizontal ? x + s : x,
      0.24,
      horizontal ? z : z + s,
      metalMat,
      colliders,
      shootables,
      { collide: false }
    );
  }
  // Slats accent
  for (const o of [-0.28, 0, 0.28]) {
    makeBox(
      group,
      horizontal ? len + 0.04 : 0.2,
      0.08,
      horizontal ? 0.2 : len + 0.04,
      horizontal ? x : x + o,
      0.56,
      horizontal ? z + o : z,
      woodMat,
      colliders,
      shootables,
      { collide: false }
    );
  }
}

export function buildMap(
  mapId: MapId,
  scene: THREE.Scene,
  shadowQuality: 'low' | 'medium' | 'high',
  isSoftwareGl: boolean
): BuiltMap {
  const group = new THREE.Group();
  const colliders: AABBCollider[] = [];
  const shootableMeshes: THREE.Mesh[] = [];
  const steelTargets: SteelTarget[] = [];
  const dummySpawns: { pos: THREE.Vector3; yaw: number }[] = [];
  const textures: THREE.Texture[] = [];

  const shadowMapSize = shadowQuality === 'high' ? 2048 : shadowQuality === 'medium' ? 1024 : 512;

  let skyColor = 0x1e2530;
  let fogColor = 0x1e2530;
  let fogNear = 24;
  let fogFar = 110;
  let playerSpawn = new THREE.Vector3(0, 0, 14);
  let playerYaw = 0;
  let bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

  const addSunKey = (color: number, intensity: number, x: number, y: number, z: number, extent = 36) => {
    const dir = new THREE.DirectionalLight(color, intensity);
    dir.position.set(x, y, z);
    dir.castShadow = !isSoftwareGl;
    dir.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    dir.shadow.camera.left = -extent;
    dir.shadow.camera.right = extent;
    dir.shadow.camera.top = extent;
    dir.shadow.camera.bottom = -extent;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 130;
    dir.shadow.bias = -0.00045;
    dir.shadow.normalBias = 0.025;
    group.add(dir);
  };

  if (mapId === 'range') {
    skyColor = 0x4b5c78;
    fogColor = 0x8f6b56;
    fogNear = 34;
    fogFar = 145;
    playerSpawn = new THREE.Vector3(0, 0, 11.2);
    playerYaw = 0;
    bounds = { minX: -17, maxX: 17, minZ: -5, maxZ: 15 };

    addSkyDome(group, textures, '#2c4166', '#8d6c61', '#e8a26a', '#ffd59a', Math.PI * 0.48);

    // Rich golden-hour directional sun + warm bounce hemi + crisp cool rim
    group.add(new THREE.HemisphereLight(0xffdcb8, 0x5c4330, 1.05));
    addSunKey(0xffbc6b, 2.75, -24, 21, -30, 42);
    const rim = new THREE.DirectionalLight(0x88b4ea, 0.72);
    rim.position.set(18, 12, 22);
    group.add(rim);

    // Distant mountain range silhouette ring
    const mtnMat = std('#4d4042', 0.94, 0.02);
    for (let i = -5; i <= 5; i++) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(16 + (Math.abs(i) % 3) * 8, 22 + (i * 3) % 10, 6),
        mtnMat
      );
      m.position.set(i * 18, 7, -86 - (Math.abs(i) % 2) * 14);
      m.rotation.y = i * 0.7;
      group.add(m);
    }

    // Concrete firing floor with bump map + extended sandy earth range
    const concTex = createConcreteTexture('#60666e', 10, true);
    const concBump = createBumpNoiseTexture(10);
    textures.push(concTex, concBump);
    const floorMat = new THREE.MeshStandardMaterial({
      map: concTex,
      bumpMap: concBump,
      bumpScale: 0.03,
      roughness: 0.62,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 3);
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const dirtTex = createConcreteTexture('#8a6f52', 18, false);
    textures.push(dirtTex);
    const dirt = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.92, metalness: 0.02 })
    );
    dirt.rotation.x = -Math.PI / 2;
    dirt.position.set(0, -0.04, -36);
    dirt.receiveShadow = true;
    group.add(dirt);
    shootableMeshes.push(dirt);

    // Painted floor distance stripes (10M - 50M)
    [
      { z: -5, label: '10M' },
      { z: -15, label: '20M' },
      { z: -25, label: '30M' },
      { z: -35, label: '40M' },
      { z: -45, label: '50M' },
    ].forEach((d) => {
      const dt = createDistanceFloorTexture(d.label);
      textures.push(dt);
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 4),
        new THREE.MeshBasicMaterial({ map: dt, transparent: true, opacity: 0.85, depthWrite: false })
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.015, d.z);
      group.add(stripe);
    });

    // Side concrete walls with corrugated upper panels & backstop earth berm
    const wallTex = createConcreteTexture('#4b525c', 6, true);
    textures.push(wallTex);
    const sideWallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78, metalness: 0.08 });
    makeBox(group, 44, 7.8, 4.5, 0, 3.9, -56, std('#66513f', 0.92, 0.02), colliders, shootableMeshes);
    makeBox(group, 42, 0.55, 1.2, 0, 7.8, -55, std('#d95b16', 0.58, 0.14), colliders, shootableMeshes, { collide: false });
    makeBox(group, 1.2, 6.2, 74, -19, 3.1, -21, sideWallMat, colliders, shootableMeshes);
    makeBox(group, 1.2, 6.2, 74, 19, 3.1, -21, sideWallMat, colliders, shootableMeshes);
    makeBox(group, 40, 5.2, 1.2, 0, 2.6, 16, sideWallMat, colliders, shootableMeshes);

    // Overhead shelter canopy with dark steel beams + glowing warm lights
    makeBox(group, 39, 0.45, 11.2, 0, 4.65, 10.4, std('#252a33', 0.56, 0.45), colliders, shootableMeshes, { collide: false });
    const lampMat = std('#fff0cf', 0.15, 0.1, '#ffcf82', 1.9);
    for (let x = -15; x <= 15; x += 5) {
      makeBox(group, 0.25, 0.4, 11.2, x, 4.25, 10.4, std('#1d2229', 0.4, 0.72), colliders, shootableMeshes, { collide: false });
      if (Math.abs(x) <= 10) {
        makeBox(group, 0.35, 0.12, 3.6, x, 4.38, 10.2, lampMat, colliders, shootableMeshes, { collide: false, shadow: false });
      }
    }

    // Angled bright orange acoustic baffles overhead
    const baffleMat = std('#ea6014', 0.55, 0.16);
    const baffleFrame = std('#1f242c', 0.45, 0.72);
    for (let z = -6; z >= -42; z -= 12) {
      const b = makeBox(group, 37, 1.45, 0.45, 0, 5.55, z, baffleMat, colliders, shootableMeshes, { collide: false });
      b.rotation.x = 0.24;
      makeBox(group, 37.2, 0.22, 0.55, 0, 6.25, z - 0.16, baffleFrame, colliders, shootableMeshes, { collide: false });
      // Support steel struts on left/right
      makeBox(group, 0.28, 3.5, 0.28, -18.2, 4.2, z, baffleFrame, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.28, 3.5, 0.28, 18.2, 4.2, z, baffleFrame, colliders, shootableMeshes, { collide: false });
    }

    // Golden-hour volumetric sunbeams slanting across downrange
    for (const z of [-4, -18, -32]) {
      addGodRay(group, textures, -5, 6.8, z, 11, 20, -0.15, 0.35, -0.68, '255, 204, 128', 0.42);
    }

    // Firing lane dividers & richly textured wood benches + ammo crates
    const woodTex = createWoodPlankTexture('#8c5b34', 2, 1);
    textures.push(woodTex);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.05 });
    const dividerMat = std('#495059', 0.72, 0.16);
    const steelLegMat = std('#1f242c', 0.38, 0.76);
    for (let i = -3; i <= 3; i++) {
      const lx = i * 5;
      if (Math.abs(i) < 3) {
        makeBox(group, 0.22, 2.75, 2.9, lx + 2.5, 1.375, 6.2, dividerMat, colliders, shootableMeshes);
        makeBox(group, 0.28, 0.1, 2.96, lx + 2.5, 2.75, 6.2, std('#ea6014', 0.55, 0.15), colliders, shootableMeshes, { collide: false });
      }
      if (i >= -2 && i <= 2) {
        makeBox(group, 2.8, 0.14, 1.05, lx, 0.92, 6.2, woodMat, colliders, shootableMeshes);
        makeBox(group, 0.14, 0.9, 0.85, lx - 1.2, 0.45, 6.2, steelLegMat, colliders, shootableMeshes);
        makeBox(group, 0.14, 0.9, 0.85, lx + 1.2, 0.45, 6.2, steelLegMat, colliders, shootableMeshes);
        // Ammo crate & spare mags on bench
        makeBox(group, 0.48, 0.28, 0.26, lx + 0.88, 1.13, 6.2, std('#425438', 0.55, 0.28), colliders, shootableMeshes, { collide: false });
        makeBox(group, 0.22, 0.09, 0.16, lx - 0.82, 1.03, 6.18, std('#272b33', 0.4, 0.65), colliders, shootableMeshes, { collide: false });
      }
    }

    // Distance sign posts (10m, 25m, 50m)
    [
      { z: -5, label: '10M' },
      { z: -20, label: '25M' },
      { z: -45, label: '50M' },
    ].forEach((d) => {
      const t = createSignTexture(d.label, '#161b22', '#f1f3f5', '#ea6014');
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.8, 0.18),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.48, metalness: 0.15 })
      );
      sign.position.set(-16.2, 1.9, d.z);
      sign.rotation.y = Math.PI / 5;
      group.add(sign);
    });

    // Steel reactive plates & paper silhouettes
    const steelMat = std('#d0d6de', 0.22, 0.92);
    const targetTex = createTargetTexture();
    textures.push(targetTex);
    const paperMat = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.88, side: THREE.DoubleSide });

    const steelCoords = [
      { x: -10, z: -10, amp: 0, speed: 0, pts: 10 },
      { x: -5, z: -18, amp: 2.2, speed: 1.5, pts: 25 },
      { x: 0, z: -24, amp: 0, speed: 0, pts: 20 },
      { x: 5, z: -34, amp: 3.1, speed: 1.8, pts: 50 },
      { x: 10, z: -46, amp: 0, speed: 0, pts: 100 },
      { x: -10, z: -38, amp: 1.8, speed: 2.2, pts: 50 },
    ];
    steelCoords.forEach((sc, idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sc.x, 0, sc.z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), std('#232830', 0.45, 0.72));
      post.position.y = 0.675;
      pivot.add(post);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 12), steelMat.clone());
      plate.rotation.x = Math.PI / 2;
      plate.position.y = 1.48;
      plate.castShadow = true;
      pivot.add(plate);
      group.add(pivot);
      const tgt: SteelTarget = {
        mesh: plate,
        pivot,
        hitTimer: 0,
        baseX: sc.x,
        moveAmp: sc.amp,
        moveSpeed: sc.speed,
        phase: idx * 1.4,
        points: sc.pts,
      };
      plate.userData = { steelTarget: tgt };
      steelTargets.push(tgt);
      shootableMeshes.push(plate);
    });

    [-12, -2, 8].forEach((px) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.05), paperMat);
      stand.position.set(px, 1.25, -14);
      stand.castShadow = true;
      group.add(stand);
      shootableMeshes.push(stand);
      // Wooden target legs
      makeBox(group, 0.08, 0.65, 0.08, px - 0.36, 0.325, -14, woodMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.08, 0.65, 0.08, px + 0.36, 0.325, -14, woodMat, colliders, shootableMeshes, { collide: false });
    });

    dummySpawns.push(
      { pos: new THREE.Vector3(-7.5, 0, -4.5), yaw: 0.15 },
      { pos: new THREE.Vector3(-2.5, 0, -5.5), yaw: 0 },
      { pos: new THREE.Vector3(2.5, 0, -5.0), yaw: -0.1 },
      { pos: new THREE.Vector3(7.5, 0, -6.5), yaw: -0.2 },
      { pos: new THREE.Vector3(0, 0, -11.5), yaw: 0 },
      { pos: new THREE.Vector3(-5, 0, -25), yaw: 0.1 },
      { pos: new THREE.Vector3(5, 0, -28), yaw: -0.1 }
    );
  } else if (mapId === 'mall') {
    skyColor = 0xb8d4f0;
    fogColor = 0xdfeaf4;
    fogNear = 36;
    fogFar = 125;
    playerSpawn = new THREE.Vector3(0, 0, 21.2);
    playerYaw = 0;
    bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

    addSkyDome(group, textures, '#4d82ba', '#9fc6e8', '#f2e8da', '#fff3cc', Math.PI * 0.25);

    group.add(new THREE.HemisphereLight(0xf6f9ff, 0x8b7e6d, 1.25));
    addSunKey(0xffe6b8, 2.55, 16, 32, 8, 36);
    const bounce = new THREE.DirectionalLight(0xaad0f5, 0.55);
    bounce.position.set(-14, 10, -16);
    group.add(bounce);

    // Glossy marble checkerboard atrium floor with bump
    const tileTex = createCheckerTileTexture('#eae5da', '#1f252e', 14);
    const tileBump = createBumpNoiseTexture(14);
    textures.push(tileTex, tileBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({
        map: tileTex,
        bumpMap: tileBump,
        bumpScale: 0.015,
        roughness: 0.16,
        metalness: 0.14,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Warm cream stone outer walls + molding trim
    const wallTex = createConcreteTexture('#dfd9cc', 8, false);
    textures.push(wallTex);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.04 });
    makeBox(group, 52, 12.2, 1, 0, 6.1, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 52, 12.2, 1, 0, 6.1, 25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 12.2, 52, -25.5, 6.1, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 12.2, 52, 25.5, 6.1, 0, wallMat, colliders, shootableMeshes);

    // Second-story balcony overhang with dark rail & translucent glass balustrade
    const deckMat = std('#cfc9bc', 0.68, 0.06);
    const ironMat = std('#282e38', 0.32, 0.85);
    const glassBalMat = new THREE.MeshStandardMaterial({
      color: 0xaed6f1,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.36,
    });
    makeBox(group, 50, 0.55, 7.2, 0, 5.2, -21.6, deckMat, colliders, shootableMeshes);
    makeBox(group, 36.4, 1.05, 0.1, 0, 6.0, -18.05, glassBalMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 36.6, 0.12, 0.18, 0, 6.55, -18.05, ironMat, colliders, shootableMeshes, { collide: false });

    makeBox(group, 7.2, 0.55, 50, -21.6, 5.2, 0, deckMat, colliders, shootableMeshes);
    makeBox(group, 0.1, 1.05, 50, -18.05, 6.0, 0, glassBalMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 0.18, 0.12, 50, -18.05, 6.55, 0, ironMat, colliders, shootableMeshes, { collide: false });

    makeBox(group, 7.2, 0.55, 50, 21.6, 5.2, 0, deckMat, colliders, shootableMeshes);
    makeBox(group, 0.1, 1.05, 50, 18.05, 6.0, 0, glassBalMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 0.18, 0.12, 50, 18.05, 6.55, 0, ironMat, colliders, shootableMeshes, { collide: false });

    // Vaulted curved glass skylight roof with iron arch ribs + purlins
    const roofGlassMat = new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const vaultGeo = new THREE.CylinderGeometry(18.5, 18.5, 52, 12, 1, true, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const vault = new THREE.Mesh(vaultGeo, roofGlassMat);
    vault.position.set(0, 10.6, 0);
    vault.scale.set(1, 0.34, 1);
    group.add(vault);

    for (let z = -22; z <= 22; z += 7.3) {
      const archGeo = new THREE.TorusGeometry(18.5, 0.32, 6, 16, Math.PI);
      const arch = new THREE.Mesh(archGeo, ironMat);
      arch.position.set(0, 10.6, z);
      arch.scale.set(1, 0.34, 1);
      group.add(arch);
    }
    for (const px of [-11, -5.5, 0, 5.5, 11]) {
      const y = 10.6 + Math.sqrt(Math.max(0, 18.5 * 18.5 - px * px)) * 0.34;
      makeBox(group, 0.22, 0.22, 52, px, y, 0, ironMat, colliders, shootableMeshes, { collide: false, shadow: false });
    }

    // Diagonal golden additive sunbeams spilling onto the marble atrium floor
    for (const z of [-11, 0, 11]) {
      addGodRay(group, textures, 3.2, 8.2, z, 8.5, 21, 0, 0.22, 0.36, '255, 232, 175', 0.44);
    }

    // Storefronts with glowing display interiors, glass bays, colored awnings & signs
    const stores = [
      { x: -24.75, z: -12, ry: Math.PI / 2, name: 'TECH HUB', accent: '#0284c7', glow: '#38bdf8' },
      { x: -24.75, z: 0, ry: Math.PI / 2, name: 'APEX GEAR', accent: '#e85d04', glow: '#fb923c' },
      { x: -24.75, z: 12, ry: Math.PI / 2, name: 'SOLE LAB', accent: '#b91c1c', glow: '#f87171' },
      { x: 24.75, z: -12, ry: -Math.PI / 2, name: 'BREW HOUSE', accent: '#b45309', glow: '#fbbf24' },
      { x: 24.75, z: 0, ry: -Math.PI / 2, name: 'ARCADE ZONE', accent: '#16a34a', glow: '#4ade80' },
      { x: 24.75, z: 12, ry: -Math.PI / 2, name: 'OPTIX', accent: '#6d28d9', glow: '#a78bfa' },
    ];
    stores.forEach((st) => {
      const t = createSignTexture(st.name, '#141820', '#f5f7fa', st.accent);
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.35, 0.22),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.38, emissive: st.accent, emissiveIntensity: 0.14 })
      );
      sign.position.set(st.x, 4.0, st.z);
      sign.rotation.y = st.ry;
      group.add(sign);

      // Glowing storefront interior backdrop + awning trim
      const shopBack = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 3.1, 0.14),
        std('#232833', 0.5, 0.1, st.glow, 0.26)
      );
      shopBack.position.set(st.x + (st.x < 0 ? 0.18 : -0.18), 1.65, st.z);
      shopBack.rotation.y = st.ry;
      group.add(shopBack);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(7.4, 0.24, 1.15),
        std(st.accent, 0.55, 0.12)
      );
      awning.position.set(st.x + (st.x < 0 ? 0.72 : -0.72), 3.22, st.z);
      awning.rotation.y = st.ry;
      awning.castShadow = true;
      group.add(awning);
    });

    // Atrium columns with decorative bases & capitals
    [-17.2, 17.2].forEach((px) => {
      [-14, -4, 6, 16].forEach((pz) => {
        makeBox(group, 1.05, 11.4, 1.05, px, 5.7, pz, std('#cbc4b7', 0.65, 0.08), colliders, shootableMeshes);
        makeBox(group, 1.45, 0.55, 1.45, px, 0.275, pz, std('#a59e90', 0.6, 0.1), colliders, shootableMeshes, { collide: false });
        makeBox(group, 1.4, 0.4, 1.4, px, 5.15, pz, ironMat, colliders, shootableMeshes, { collide: false });
      });
    });

    // Multi-tiered central stone fountain with glossy water + spray column
    const stone = std('#a49d90', 0.68, 0.08);
    makeBox(group, 6.8, 0.9, 6.8, 0, 0.45, 0, stone, colliders, shootableMeshes);
    makeBox(group, 7.2, 0.22, 7.2, 0, 0.92, 0, std('#c4bdb0', 0.55, 0.08), colliders, shootableMeshes, { collide: false });
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.16, 5.6),
      new THREE.MeshStandardMaterial({ color: 0x39a2c4, roughness: 0.06, metalness: 0.28 })
    );
    water.position.set(0, 0.9, 0);
    group.add(water);
    makeBox(group, 1.65, 1.6, 1.65, 0, 1.5, 0, stone, colliders, shootableMeshes);
    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.1, 0.42, 10), stone);
    upperBowl.position.set(0, 2.45, 0);
    upperBowl.castShadow = true;
    group.add(upperBowl);
    const upperWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.08, 10),
      std('#59c4e6', 0.08, 0.22, '#39a2c4', 0.25)
    );
    upperWater.position.set(0, 2.66, 0);
    group.add(upperWater);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.45, 1.25, 8),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.1, transparent: true, opacity: 0.65 })
    );
    spout.position.set(0, 3.3, 0);
    group.add(spout);

    // Slatted wood benches & rich multi-frond palm trees
    const benchWoodTex = createWoodPlankTexture('#8c5b34', 2, 1);
    textures.push(benchWoodTex);
    const benchMat = new THREE.MeshStandardMaterial({ map: benchWoodTex, roughness: 0.62, metalness: 0.06 });
    [
      [-7.8, 0, false],
      [7.8, 0, false],
      [0, -9.2, true],
      [0, 9.2, true],
    ].forEach(([bx, bz, horiz]) => {
      addSlattedBench(group, bx as number, bz as number, horiz as boolean, benchMat, ironMat, colliders, shootableMeshes);
    });

    [
      [-10.5, -10.5],
      [10.5, -10.5],
      [-10.5, 10.5],
      [10.5, 10.5],
    ].forEach(([tx, tz]) => addPalmTree(group, tx, tz, colliders, shootableMeshes));

    // Escalator ramp silhouette leading up to rear balcony
    const esc = makeBox(group, 3.8, 0.6, 8.8, -6.5, 2.4, -18.5, ironMat, colliders, shootableMeshes, { collide: false });
    esc.rotation.x = 0.56;
    const esc2 = makeBox(group, 3.8, 0.6, 8.8, 6.5, 2.4, -18.5, ironMat, colliders, shootableMeshes, { collide: false });
    esc2.rotation.x = 0.56;

    dummySpawns.push(
      { pos: new THREE.Vector3(-6, 0, 10), yaw: 0.4 },
      { pos: new THREE.Vector3(6.5, 0, 11), yaw: -0.35 },
      { pos: new THREE.Vector3(-5, 0, 4), yaw: 0.8 },
      { pos: new THREE.Vector3(5, 0, -4), yaw: -0.5 },
      { pos: new THREE.Vector3(-9, 0, -3), yaw: 1.2 },
      { pos: new THREE.Vector3(9.5, 0, -1), yaw: -1.1 },
      { pos: new THREE.Vector3(-3, 0, -13), yaw: 0.2 },
      { pos: new THREE.Vector3(4, 0, -14), yaw: -0.25 },
      { pos: new THREE.Vector3(-14, 0, 2), yaw: 1.4 },
      { pos: new THREE.Vector3(14, 0, -8), yaw: -1.5 },
      { pos: new THREE.Vector3(0, 0, -18), yaw: 0 },
      { pos: new THREE.Vector3(0, 0, 13.5), yaw: 0 }
    );
  } else if (mapId === 'grocery') {
    skyColor = 0x1c252f;
    fogColor = 0x26323e;
    fogNear = 20;
    fogFar = 74;
    playerSpawn = new THREE.Vector3(0, 0, 18.2);
    playerYaw = 0;
    bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };

    group.add(new THREE.HemisphereLight(0xe4f3ff, 0x454e58, 1.2));
    addSunKey(0xf0f8ff, 1.85, 6, 20, 8, 30);

    // Glossy scuffed linoleum tile floor with bump
    const linTex = createCheckerTileTexture('#9ea6ae', '#848d96', 14);
    const linBump = createBumpNoiseTexture(14);
    textures.push(linTex, linBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      new THREE.MeshStandardMaterial({
        map: linTex,
        bumpMap: linBump,
        bumpScale: 0.014,
        roughness: 0.18,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Crisp off-white walls with dark orange accent band + acoustic ceiling grid
    const wallMat = std('#d7dde3', 0.78, 0.04);
    makeBox(group, 44, 7.2, 0.8, 0, 3.6, -21.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 44, 7.2, 0.8, 0, 3.6, 21.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 7.2, 44, -21.5, 3.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 7.2, 44, 21.5, 3.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 43.2, 0.48, 0.16, 0, 5.2, -21.0, std('#1f7a42', 0.55, 0.1), colliders, shootableMeshes, { collide: false });
    makeBox(group, 44, 0.4, 44, 0, 7.1, 0, std('#252b34', 0.86, 0.1), colliders, shootableMeshes, { collide: false });

    // Back wall hero signs (FRESH MART / BAKERY / DAIRY)
    [
      { x: -11, text: 'DAIRY', accent: '#0284c7' },
      { x: 0, text: 'FRESHMART', accent: '#16a34a' },
      { x: 11, text: 'BAKERY', accent: '#d97706' },
    ].forEach((s) => {
      const t = createSignTexture(s.text, '#13171f', '#ffffff', s.accent);
      textures.push(t);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.35, 0.2),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, emissive: s.accent, emissiveIntensity: 0.18 })
      );
      board.position.set(s.x, 5.7, -20.85);
      group.add(board);
    });

    // Fluorescent suspended strip lamps + subtle cool light beams
    const lampMat = std('#eff8ff', 0.14, 0.08, '#c2e8ff', 1.9);
    const frameMat = std('#3b424c', 0.45, 0.6);
    for (let x = -14; x <= 14; x += 7) {
      for (let z = -12; z <= 12; z += 12) {
        makeBox(group, 0.6, 0.16, 6.6, x, 6.72, z, frameMat, colliders, shootableMeshes, { collide: false, shadow: false });
        makeBox(group, 0.42, 0.1, 6.2, x, 6.62, z, lampMat, colliders, shootableMeshes, { collide: false, shadow: false });
      }
      addGodRay(group, textures, x, 4.1, -3, 3.6, 5.8, 0, 0, 0, '210, 238, 255', 0.12);
    }

    // Chilled glowing glass freezer doors lining left wall with stocked items inside
    const freezerMat = std('#2b3b4c', 0.25, 0.55);
    makeBox(group, 1.6, 3.25, 29, -20.2, 1.625, -2, freezerMat, colliders, shootableMeshes);
    const glowDoor = new THREE.MeshStandardMaterial({
      color: 0xc2ecff,
      roughness: 0.08,
      metalness: 0.25,
      emissive: 0x72c8f5,
      emissiveIntensity: 0.52,
      transparent: true,
      opacity: 0.55,
    });
    for (let z = -14; z <= 10; z += 3.4) {
      makeBox(group, 0.08, 2.35, 2.85, -19.36, 1.62, z, glowDoor, colliders, shootableMeshes, { collide: false, shadow: false });
      // Interior stocked blocks visible through glass
      makeBox(group, 0.4, 0.4, 2.2, -19.65, 1.0, z, std('#2b7cc9', 0.6, 0.1), colliders, shootableMeshes, { collide: false, shadow: false });
      makeBox(group, 0.4, 0.4, 2.2, -19.65, 1.65, z, std('#d95b16', 0.6, 0.1), colliders, shootableMeshes, { collide: false, shadow: false });
      makeBox(group, 0.4, 0.4, 2.2, -19.65, 2.25, z, std('#e5e7eb', 0.6, 0.1), colliders, shootableMeshes, { collide: false, shadow: false });
    }

    // Densely stocked grocery aisles using InstancedMesh for 60fps performance
    const shelfFrame = std('#d8dce2', 0.48, 0.44);
    const aisleXs = [-11.5, -4.5, 2.5, 9.5];
    const prodColors = [0xc93b2b, 0x2b7cc9, 0xd99a1e, 0x2f8f53, 0xd9621e, 0xe5e7eb, 0x8b3fb8, 0xfacc15];
    const itemGeo = new THREE.BoxGeometry(0.32, 0.36, 0.55);
    const itemMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.08, flatShading: true });
    const zStart = -11.6;
    const zEnd = 3.8;
    const zStep = 0.72;
    const perRow = Math.floor((zEnd - zStart) / zStep) + 1;
    const totalItems = aisleXs.length * 4 * perRow * 2;
    const products = new THREE.InstancedMesh(itemGeo, itemMat, totalItems);
    const obj = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;

    aisleXs.forEach((ax, aisleIdx) => {
      makeBox(group, 1.5, 2.65, 17, ax, 1.325, -4, shelfFrame, colliders, shootableMeshes);
      // Orange endcap header
      makeBox(group, 1.62, 0.25, 17.2, ax, 2.72, -4, std('#1f7a42', 0.55, 0.12), colliders, shootableMeshes, { collide: false });
      for (let row = 0; row < 4; row++) {
        const y = 0.52 + row * 0.58;
        for (let zi = 0; zi < perRow; zi++) {
          const z = zStart + zi * zStep;
          const cA = prodColors[(row * 3 + zi + aisleIdx) % prodColors.length];
          const cB = prodColors[(row * 5 + zi * 2 + aisleIdx) % prodColors.length];
          const hScaleA = 0.8 + ((zi + row) % 3) * 0.16;
          const hScaleB = 0.78 + ((zi + aisleIdx) % 3) * 0.18;

          obj.position.set(ax - 0.68, y, z);
          obj.scale.set(1, hScaleA, 0.9);
          obj.updateMatrix();
          products.setMatrixAt(idx, obj.matrix);
          products.setColorAt(idx, col.setHex(cA));
          idx++;

          obj.position.set(ax + 0.68, y, z);
          obj.scale.set(1, hScaleB, 0.9);
          obj.updateMatrix();
          products.setMatrixAt(idx, obj.matrix);
          products.setColorAt(idx, col.setHex(cB));
          idx++;
        }
      }

      // Hanging aisle sign with suspension rods
      const t = createSignTexture(`AISLE ${aisleIdx + 1}`, '#13171f', '#f1f3f5', '#e85d04');
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.68, 0.14),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 })
      );
      sign.position.set(ax, 4.35, 4.9);
      group.add(sign);
      makeBox(group, 0.05, 2.2, 0.05, ax - 1.0, 5.7, 4.9, frameMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.05, 2.2, 0.05, ax + 1.0, 5.7, 4.9, frameMat, colliders, shootableMeshes, { collide: false });
    });
    if (products.instanceColor) products.instanceColor.needsUpdate = true;
    products.computeBoundingSphere();
    group.add(products);

    // Checkout counters with conveyor belt, register, and lane number light
    [-12, -5, 2, 9].forEach((cx) => {
      makeBox(group, 1.35, 1.0, 4.4, cx, 0.5, 11.5, std('#272e38', 0.46, 0.5), colliders, shootableMeshes);
      makeBox(group, 0.72, 0.06, 2.8, cx, 1.02, 10.9, std('#15181e', 0.75, 0.15), colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.42, 0.36, 0.42, cx, 1.2, 12.8, std('#1c2129', 0.35, 0.65), colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.06, 1.85, 0.06, cx + 0.5, 1.9, 13.0, frameMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.34, 0.24, 0.34, cx + 0.5, 2.85, 13.0, std('#fbbf24', 0.2, 0.1, '#f59e0b', 1.4), colliders, shootableMeshes, { collide: false, shadow: false });
    });

    // Produce display island with sloped wood bins & colorful fruit piles
    const prodWoodTex = createWoodPlankTexture('#6e4e32', 2, 1);
    textures.push(prodWoodTex);
    const prodWood = new THREE.MeshStandardMaterial({ map: prodWoodTex, roughness: 0.78 });
    makeBox(group, 3.4, 1.05, 10.4, 16.5, 0.525, -3, prodWood, colliders, shootableMeshes);
    makeBox(group, 2.6, 0.42, 2.8, 16.5, 1.22, -6.2, std('#4b8f42', 0.72), colliders, shootableMeshes, { collide: false });
    makeBox(group, 2.6, 0.42, 2.8, 16.5, 1.22, -3.0, std('#c93b2b', 0.68), colliders, shootableMeshes, { collide: false });
    makeBox(group, 2.6, 0.42, 2.8, 16.5, 1.22, 0.2, std('#f59e0b', 0.68), colliders, shootableMeshes, { collide: false });

    // Wireframe-style shopping carts (handles, baskets, wheels)
    [
      [-15, 14.5],
      [14, 13.5],
    ].forEach(([cx, cz]) => {
      makeBox(group, 0.75, 0.62, 1.12, cx, 0.7, cz, std('#a5aeb8', 0.28, 0.88), colliders, shootableMeshes);
      makeBox(group, 0.78, 0.08, 0.08, cx, 1.06, cz + 0.58, std('#e85d04', 0.4, 0.2), colliders, shootableMeshes, { collide: false });
    });

    dummySpawns.push(
      { pos: new THREE.Vector3(-8, 0, 2), yaw: 0.1 },
      { pos: new THREE.Vector3(-8, 0, -7), yaw: 0 },
      { pos: new THREE.Vector3(-1, 0, 5), yaw: -0.15 },
      { pos: new THREE.Vector3(-1, 0, -4), yaw: 0.2 },
      { pos: new THREE.Vector3(-1, 0, -13), yaw: 0 },
      { pos: new THREE.Vector3(6, 0, 1), yaw: -0.3 },
      { pos: new THREE.Vector3(6, 0, -9), yaw: 0.1 },
      { pos: new THREE.Vector3(13, 0, -3), yaw: -1.1 },
      { pos: new THREE.Vector3(-15, 0, -3), yaw: 1.2 },
      { pos: new THREE.Vector3(-8.5, 0, 11.5), yaw: 0 },
      { pos: new THREE.Vector3(5.5, 0, 11.5), yaw: 0 },
      { pos: new THREE.Vector3(0, 0, -17), yaw: 0 }
    );
  } else if (mapId === 'warehouse') {
    skyColor = 0x262933;
    fogColor = 0x3b3532;
    fogNear = 24;
    fogFar = 96;
    playerSpawn = new THREE.Vector3(0, 0, 20.2);
    playerYaw = 0;
    bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

    addSkyDome(group, textures, '#2c3d59', '#706875', '#d99862', '#ffcb80', Math.PI * 0.1);

    group.add(new THREE.HemisphereLight(0x9fb5d4, 0x544030, 0.95));
    addSunKey(0xffba63, 2.55, 22, 26, -14, 36);

    const floorTex = createConcreteTexture('#50565f', 12, true);
    const floorBump = createBumpNoiseTexture(12);
    textures.push(floorTex, floorBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: floorBump,
        bumpScale: 0.032,
        roughness: 0.56,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Painted yellow safety floor lane lines
    const lineMat = std('#e6a91c', 0.62, 0.08);
    makeBox(group, 0.18, 0.02, 42, -5.2, 0.01, 0, lineMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 0.18, 0.02, 42, 5.2, 0.01, 0, lineMat, colliders, shootableMeshes, { collide: false, shadow: false });

    // Outer warehouse walls + open sunlit loading bay door on far wall
    const wallTex = createCorrugatedMetalTexture('#404650', 6, 2);
    textures.push(wallTex);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.68, metalness: 0.34 });
    makeBox(group, 20, 13.5, 1, -16, 6.75, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 20, 13.5, 1, 16, 6.75, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 12, 5.5, 1, 0, 10.75, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 52, 13.5, 1, 0, 6.75, 25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 13.5, 52, -25.5, 6.75, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 13.5, 52, 25.5, 6.75, 0, wallMat, colliders, shootableMeshes);

    // Bright exterior bay wall glow outside open loading door
    const outdoorGround = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 26),
      std('#85786c', 0.85, 0.02)
    );
    outdoorGround.rotation.x = -Math.PI / 2;
    outdoorGround.position.set(0, -0.02, -38);
    group.add(outdoorGround);

    // High glowing skylight clerestory strips on right wall
    const skyWin = std('#ffe6ba', 0.1, 0.1, '#ffd080', 1.4);
    for (let z = -16; z <= 16; z += 10.5) {
      makeBox(group, 0.2, 2.2, 6.5, 24.9, 10.2, z, skyWin, colliders, shootableMeshes, { collide: false, shadow: false });
      addGodRay(group, textures, 12, 5.6, z, 7.2, 16, 0, 0.25, -0.78, '255, 206, 130', 0.34);
    }
    // Loading bay sunlight shaft
    addGodRay(group, textures, 0, 4.8, -19, 10.5, 15, 0.48, 0, 0, '255, 218, 150', 0.38);

    // Steel H-beam vertical columns, rafters & hanging sodium pendant lamps
    const beamMat = std('#232832', 0.42, 0.82);
    const bulbMat = std('#ffd89a', 0.15, 0.1, '#ffa53b', 2.0);
    for (let z = -18; z <= 18; z += 12) {
      makeBox(group, 50, 0.72, 0.62, 0, 12.1, z, beamMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.65, 12.2, 0.65, -24.4, 6.1, z, beamMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.65, 12.2, 0.65, 24.4, 6.1, z, beamMat, colliders, shootableMeshes, { collide: false });
      [-12, 0, 12].forEach((x) => {
        makeBox(group, 0.06, 1.5, 0.06, x, 11.2, z, beamMat, colliders, shootableMeshes, { collide: false, shadow: false });
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.45, 8), beamMat);
        shade.position.set(x, 10.35, z);
        group.add(shade);
        makeBox(group, 0.6, 0.18, 0.6, x, 10.12, z, bulbMat, colliders, shootableMeshes, { collide: false, shadow: false });
      });
    }

    // Stacked corrugated-metal shipping containers
    const makeContainer = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => {
      const t = createCorrugatedMetalTexture(color, w > d ? 4 : 2, 1);
      textures.push(t);
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.56, metalness: 0.42 });
      makeBox(group, w, h, d, x, y, z, m, colliders, shootableMeshes);
      // Darker frame trim edges
      makeBox(group, w + 0.08, 0.18, d + 0.08, x, y + h / 2 - 0.08, z, beamMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, w + 0.08, 0.18, d + 0.08, x, y - h / 2 + 0.08, z, beamMat, colliders, shootableMeshes, { collide: false });
    };
    makeContainer(3.2, 3.2, 9.6, -13, 1.6, -8, '#963228');
    makeContainer(3.2, 3.2, 9.6, -13, 4.8, -8, '#2d577c');
    makeContainer(9.6, 3.2, 3.2, 8, 1.6, -12, '#475c3d');
    makeContainer(3.2, 3.2, 9.6, 14, 1.6, 5, '#2b4d6a');
    makeContainer(8.6, 3.2, 3.2, -9, 1.6, 9, '#9c6f27');

    // Wood-plank crates + metal oil drums
    const crateTex = createWoodPlankTexture('#8c633b', 1, 1);
    textures.push(crateTex);
    const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.78, metalness: 0.05 });
    [
      [-3, -2, 1.6],
      [-1.2, -2.5, 1.2],
      [4, 4, 1.8],
      [5.5, 2.5, 1.1],
      [-18, 14, 1.6],
      [18, -17, 1.6],
    ].forEach(([x, z, s]) => {
      makeBox(group, s, s, s, x, s / 2, z, crateMat, colliders, shootableMeshes);
    });

    const drumMatRed = std('#b91c1c', 0.42, 0.62);
    const drumMatBlue = std('#1d4ed8', 0.42, 0.62);
    [
      [-10.2, -13.8, drumMatRed],
      [-9.3, -13.5, drumMatBlue],
      [9.5, 9.5, drumMatRed],
      [10.4, 9.2, drumMatRed],
    ].forEach(([dx, dz, dm]) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.15, 10), dm as THREE.Material);
      barrel.position.set(dx as number, 0.575, dz as number);
      barrel.castShadow = true;
      group.add(barrel);
      shootableMeshes.push(barrel);
    });

    // Detailed yellow forklift (chassis, counterweight, overhead cage, dual mast, forks, wheels)
    const fyMat = std('#e0a016', 0.42, 0.45);
    const darkSteel = std('#1c2026', 0.38, 0.8);
    makeBox(group, 1.6, 0.95, 2.5, 3.5, 0.72, -5.5, fyMat, colliders, shootableMeshes);
    makeBox(group, 1.56, 0.65, 0.7, 3.5, 1.18, -4.35, fyMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 1.45, 0.14, 1.35, 3.5, 2.45, -5.25, darkSteel, colliders, shootableMeshes, { collide: false });
    for (const cx of [-0.66, 0.66]) {
      for (const cz of [-0.6, 0.6]) {
        makeBox(group, 0.08, 1.3, 0.08, 3.5 + cx, 1.8, -5.25 + cz, darkSteel, colliders, shootableMeshes, { collide: false });
      }
      // Mast rails & steel forks
      makeBox(group, 0.14, 2.85, 0.16, 3.5 + cx * 0.62, 1.55, -6.88, darkSteel, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.14, 0.07, 1.35, 3.5 + cx * 0.55, 0.18, -7.55, darkSteel, colliders, shootableMeshes, { collide: false });
    }
    const wheelMat = std('#18191d', 0.88, 0.06);
    for (const wx of [2.66, 4.34]) {
      for (const wz of [-4.65, -6.35]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.36, wz);
        group.add(w);
      }
    }

    dummySpawns.push(
      { pos: new THREE.Vector3(-4, 0, 5), yaw: 0.2 },
      { pos: new THREE.Vector3(6, 0, 9), yaw: -0.4 },
      { pos: new THREE.Vector3(0, 0, -2), yaw: 0 },
      { pos: new THREE.Vector3(-8, 0, -6), yaw: 0.5 },
      { pos: new THREE.Vector3(9, 0, -6), yaw: -0.6 },
      { pos: new THREE.Vector3(0, 0, -14), yaw: 0.1 },
      { pos: new THREE.Vector3(-18, 0, -15), yaw: 0.8 },
      { pos: new THREE.Vector3(17, 0, -11), yaw: -0.9 },
      { pos: new THREE.Vector3(-15, 0, 2), yaw: 1.0 },
      { pos: new THREE.Vector3(10, 0, 14), yaw: -0.3 }
    );
  } else if (mapId === 'rooftop') {
    skyColor = 0x3b2c43;
    fogColor = 0xc97b58;
    fogNear = 34;
    fogFar = 160;
    playerSpawn = new THREE.Vector3(0, 0, 16);
    playerYaw = 0;
    bounds = { minX: -18, maxX: 18, minZ: -18, maxZ: 18 };

    addSkyDome(group, textures, '#281d3d', '#8e4b62', '#f29559', '#ffe1a8', Math.PI * 0.55);

    group.add(new THREE.HemisphereLight(0xffcda0, 0x352946, 1.15));
    addSunKey(0xff9448, 2.85, -30, 16, -24, 34);
    const fill = new THREE.DirectionalLight(0x8899e0, 0.72);
    fill.position.set(18, 14, 18);
    group.add(fill);

    const roofTex = createConcreteTexture('#5d5860', 10, true);
    const roofBump = createBumpNoiseTexture(10);
    textures.push(roofTex, roofBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({
        map: roofTex,
        bumpMap: roofBump,
        bumpScale: 0.03,
        roughness: 0.68,
        metalness: 0.08,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Parapet walls with coping caps & tubular metal safety railings
    const para = std('#4c4852', 0.82, 0.1);
    const capMat = std('#6a6670', 0.6, 0.22);
    const railMat = std('#262a33', 0.36, 0.82);
    makeBox(group, 40, 1.25, 0.85, 0, 0.625, -19.6, para, colliders, shootableMeshes);
    makeBox(group, 40, 1.25, 0.85, 0, 0.625, 19.6, para, colliders, shootableMeshes);
    makeBox(group, 0.85, 1.25, 40, -19.6, 0.625, 0, para, colliders, shootableMeshes);
    makeBox(group, 0.85, 1.25, 40, 19.6, 0.625, 0, para, colliders, shootableMeshes);
    makeBox(group, 40.3, 0.16, 1.0, 0, 1.28, -19.6, capMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 40.3, 0.16, 1.0, 0, 1.28, 19.6, capMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 1.0, 0.16, 40.3, -19.6, 1.28, 0, capMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 1.0, 0.16, 40.3, 19.6, 1.28, 0, capMat, colliders, shootableMeshes, { collide: false });
    // Safety top rail bar
    makeBox(group, 39.2, 0.08, 0.08, 0, 1.82, -19.6, railMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.08, 0.08, 39.2, -19.6, 1.82, 0, railMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.08, 0.08, 39.2, 19.6, 1.82, 0, railMat, colliders, shootableMeshes, { collide: false });

    // Detailed HVAC units with circular fan grilles & ductwork
    const hvacMat = std('#7c838e', 0.44, 0.65);
    makeBox(group, 5.4, 2.45, 3.6, -9.5, 1.225, -5.5, hvacMat, colliders, shootableMeshes);
    for (const fx of [-10.9, -8.1]) {
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 14), railMat);
      fanRing.position.set(fx, 2.52, -5.5);
      group.add(fanRing);
    }
    makeBox(group, 1.1, 0.85, 6.2, -9.5, 0.72, -10.3, hvacMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 3.6, 2.1, 3.4, 10, 1.05, 3.5, hvacMat, colliders, shootableMeshes);
    const sideFan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 12), railMat);
    sideFan.position.set(10, 2.16, 3.5);
    group.add(sideFan);

    // Stairwell bulkhead access hatch with warm caged light
    makeBox(group, 4.6, 3.2, 5.2, -12.5, 1.6, 11.5, para, colliders, shootableMeshes);
    makeBox(group, 1.15, 2.2, 0.14, -10.18, 1.1, 11.5, std('#6a3d2b', 0.52, 0.35), colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.28, 0.22, 0.24, -10.12, 2.52, 11.5, std('#ffd08a', 0.2, 0.1, '#ff9d3b', 1.8), colliders, shootableMeshes, { collide: false, shadow: false });

    // Elevated wood-stave water tower on cross-braced steel legs
    const staveTex = createWoodPlankTexture('#75543a', 3, 1);
    textures.push(staveTex);
    const towerMat = new THREE.MeshStandardMaterial({ map: staveTex, roughness: 0.78, metalness: 0.08 });
    [
      [-1.85, -1.85],
      [1.85, -1.85],
      [-1.85, 1.85],
      [1.85, 1.85],
    ].forEach(([lx, lz]) => {
      makeBox(group, 0.26, 4.25, 0.26, 11 + lx, 2.125, -11 + lz, railMat, colliders, shootableMeshes);
    });
    makeBox(group, 3.8, 0.16, 0.14, 11, 2.1, -12.85, railMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 3.8, 0.16, 0.14, 11, 2.1, -9.15, railMat, colliders, shootableMeshes, { collide: false });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 3.6, 14), towerMat);
    tank.position.set(11, 5.9, -11);
    tank.castShadow = true;
    group.add(tank);
    // Steel tension hoops around wood tank
    for (const hy of [4.6, 5.5, 6.4, 7.2]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.05, 6, 18), railMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(11, hy, -11);
      group.add(hoop);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.55, 14), railMat);
    cap.position.set(11, 8.45, -11);
    group.add(cap);

    // Pyramid glass skylight with glowing warm interior
    makeBox(group, 6.4, 0.65, 6.4, -1.5, 0.325, 2, railMat, colliders, shootableMeshes);
    const pyr = new THREE.Mesh(
      new THREE.ConeGeometry(4.1, 1.85, 4),
      new THREE.MeshStandardMaterial({
        color: 0xffd5a2,
        roughness: 0.08,
        metalness: 0.35,
        emissive: 0xff9d54,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.72,
      })
    );
    pyr.position.set(-1.5, 1.52, 2);
    pyr.rotation.y = Math.PI / 4;
    group.add(pyr);

    // Illuminated sunset city skyline (InstancedMesh with emissive glowing windows!)
    const cityWinTex = createCityWindowTexture();
    textures.push(cityWinTex);
    const cityGeo = new THREE.BoxGeometry(1, 1, 1);
    const cityMat = new THREE.MeshStandardMaterial({
      color: 0x352e3f,
      map: cityWinTex,
      emissive: 0xffffff,
      emissiveMap: cityWinTex,
      emissiveIntensity: 0.55,
      roughness: 0.68,
      metalness: 0.2,
    });
    const count = 95;
    const city = new THREE.InstancedMesh(cityGeo, cityMat, count);
    const dummyObj = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
      const dist = 38 + Math.random() * 68;
      const w = 7 + Math.random() * 14;
      const h = 28 + Math.random() * 82;
      dummyObj.position.set(Math.cos(ang) * dist, -44 + h / 2, Math.sin(ang) * dist);
      dummyObj.scale.set(w, h, w);
      dummyObj.rotation.y = Math.random() * 0.25;
      dummyObj.updateMatrix();
      city.setMatrixAt(i, dummyObj.matrix);
    }
    city.computeBoundingSphere();
    group.add(city);

    dummySpawns.push(
      { pos: new THREE.Vector3(-4, 0, 10), yaw: 0.2 },
      { pos: new THREE.Vector3(5, 0, 8), yaw: -0.3 },
      { pos: new THREE.Vector3(-12, 0, 3), yaw: 0.6 },
      { pos: new THREE.Vector3(1, 0, -4), yaw: 0 },
      { pos: new THREE.Vector3(-5, 0, -12), yaw: 0.2 },
      { pos: new THREE.Vector3(6, 0, -10), yaw: -0.35 },
      { pos: new THREE.Vector3(12, 0, -2), yaw: -1.1 },
      { pos: new THREE.Vector3(-12, 0, -13), yaw: 0.5 },
      { pos: new THREE.Vector3(0, 0, -15), yaw: 0 }
    );
  } else if (mapId === 'construction') {
    // Construction Site — Amber Dusk multi-level concrete & steel structure with crane
    skyColor = 0x3b2f3d;
    fogColor = 0xb8764c;
    fogNear = 36;
    fogFar = 155;
    playerSpawn = new THREE.Vector3(0, 0, 21.5);
    playerYaw = 0;
    bounds = { minX: -26, maxX: 26, minZ: -26, maxZ: 26 };

    addSkyDome(group, textures, '#222b45', '#87574c', '#e89854', '#ffd08a', Math.PI * 0.42);

    group.add(new THREE.HemisphereLight(0xffcf9b, 0x3c342e, 1.05));
    addSunKey(0xff9f52, 2.75, -28, 22, -18, 46);
    const coolFill = new THREE.DirectionalLight(0x88b2e2, 0.65);
    coolFill.position.set(22, 16, 20);
    group.add(coolFill);

    // Poured concrete slab with bump map & muddy gravel perimeter
    const slabTex = createConcreteTexture('#686a6e', 14, true);
    const slabBump = createBumpNoiseTexture(14);
    textures.push(slabTex, slabBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 58),
      new THREE.MeshStandardMaterial({
        map: slabTex,
        bumpMap: slabBump,
        bumpScale: 0.036,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const earth = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      std('#6f5b49', 0.96, 0.02)
    );
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = -0.05;
    group.add(earth);

    // Hazard stripe perimeter barrier walls
    const hazardTex = createHazardStripeTexture(8, 1);
    textures.push(hazardTex);
    const barrierMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.62, metalness: 0.08 });
    const concreteMat = std('#787b80', 0.86, 0.06);
    const girderMat = std('#8c4727', 0.52, 0.62);
    const steelMat = std('#282e36', 0.42, 0.82);
    const yellowMat = std('#e6a519', 0.44, 0.35);

    for (let x = -22; x <= 22; x += 11) {
      makeBox(group, 9.8, 1.05, 0.7, x, 0.525, -25.8, concreteMat, colliders, shootableMeshes);
      makeBox(group, 9.8, 0.28, 0.76, x, 1.02, -25.8, barrierMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 9.8, 1.05, 0.7, x, 0.525, 25.8, concreteMat, colliders, shootableMeshes);
    }
    makeBox(group, 0.7, 1.15, 52, -26.2, 0.575, 0, concreteMat, colliders, shootableMeshes);
    makeBox(group, 0.7, 1.15, 52, 26.2, 0.575, 0, concreteMat, colliders, shootableMeshes);

    // Unfinished multi-level steel & concrete core building
    makeBox(group, 18, 0.65, 14, 0, 5.2, -10, concreteMat, colliders, shootableMeshes);
    makeBox(group, 12, 0.65, 10, -3, 10.2, -10, concreteMat, colliders, shootableMeshes);
    for (const cx of [-8.5, -2.8, 2.8, 8.5]) {
      for (const cz of [-16.5, -3.5]) {
        makeBox(group, 0.65, 10.8, 0.65, cx, 5.4, cz, girderMat, colliders, shootableMeshes);
      }
    }
    // Exposed roof rebar beams
    for (let rx = -8; rx <= 8; rx += 3.2) {
      makeBox(group, 0.22, 0.35, 14.4, rx, 5.65, -10, steelMat, colliders, shootableMeshes, { collide: false });
    }
    // Concrete ramp leading toward mid deck visual
    const ramp = makeBox(group, 3.6, 0.4, 12.2, -12.6, 2.4, -3.5, concreteMat, colliders, shootableMeshes, { collide: false });
    ramp.rotation.x = -0.42;

    // Towering yellow lattice crane silhouette off back-right
    makeBox(group, 2.2, 34, 2.2, 18.5, 17, -18, yellowMat, colliders, shootableMeshes);
    makeBox(group, 34, 2.1, 2.1, 6, 33.8, -18, yellowMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 2.8, 2.6, 3.2, 18.5, 31.8, -18, steelMat, colliders, shootableMeshes, { collide: false });
    // Crane hanging steel beam cable
    makeBox(group, 0.14, 18, 0.14, -3, 24.5, -18, steelMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 9.5, 0.45, 0.55, -3, 15.5, -18, girderMat, colliders, shootableMeshes, { collide: false });

    // Volumetric amber dust shafts cutting through the steel frame
    for (const x of [-6, 4, 13]) {
      addGodRay(group, textures, x, 8.2, -6, 9, 22, 0.1, 0.25, -0.58, '255, 196, 122', 0.34);
    }

    // Brick pallets, timber stacks, scaffolding & traffic cones
    const brickMat = std('#9e442c', 0.88, 0.04);
    const woodTex = createWoodPlankTexture('#a67c4e', 2, 1);
    textures.push(woodTex);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
    [
      [-12, 8],
      [-10.2, 8.5],
      [9.5, 6],
      [11.2, 5.2],
      [0, -1],
      [-16, -8],
    ].forEach(([bx, bz]) => {
      makeBox(group, 1.4, 0.18, 1.2, bx, 0.09, bz, woodMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 1.28, 1.15, 1.08, bx, 0.76, bz, brickMat, colliders, shootableMeshes);
    });

    // Steel tube scaffolding frame on left side
    for (let sz = -6; sz <= 6; sz += 6) {
      makeBox(group, 0.12, 6.2, 0.12, -20.5, 3.1, sz, steelMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.12, 6.2, 0.12, -18.5, 3.1, sz, steelMat, colliders, shootableMeshes, { collide: false });
    }
    makeBox(group, 2.2, 0.16, 12.6, -19.5, 3.0, 0, woodMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 2.2, 0.16, 12.6, -19.5, 5.8, 0, woodMat, colliders, shootableMeshes, { collide: false });

    // Bright orange safety cones & floodlight tripod
    const coneMat = std('#f97316', 0.55, 0.08);
    [
      [-5, 14],
      [5, 14],
      [-2.5, 4],
      [6.5, -2],
      [14, 12],
      [-14, 14],
    ].forEach(([cx, cz]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 8), coneMat);
      cone.position.set(cx, 0.34, cz);
      cone.castShadow = true;
      group.add(cone);
    });

    // Site signage + distant unfinished tower silhouettes
    const signTex = createSignTexture('HARD HAT AREA', '#facc15', '#111827', '#ea580c');
    textures.push(signTex);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.0, 0.14),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 })
    );
    sign.position.set(0, 2.4, -25.1);
    group.add(sign);

    dummySpawns.push(
      { pos: new THREE.Vector3(-8, 0, 14), yaw: 0.25 },
      { pos: new THREE.Vector3(7, 0, 13), yaw: -0.3 },
      { pos: new THREE.Vector3(-4, 0, 6), yaw: 0.15 },
      { pos: new THREE.Vector3(5, 0, 4), yaw: -0.2 },
      { pos: new THREE.Vector3(-12, 0, 1), yaw: 0.6 },
      { pos: new THREE.Vector3(12, 0, -1), yaw: -0.5 },
      { pos: new THREE.Vector3(-3, 0, -8), yaw: 0 },
      { pos: new THREE.Vector3(4, 0, -12), yaw: -0.15 },
      { pos: new THREE.Vector3(-14, 0, -14), yaw: 0.7 },
      { pos: new THREE.Vector3(14, 0, -14), yaw: -0.8 },
      { pos: new THREE.Vector3(0, 0, -20), yaw: 0 },
      { pos: new THREE.Vector3(18, 0, 9), yaw: -1.1 }
    );
  } else if (mapId === 'desert') {
    // Desert Compound — High-noon sun-baked adobe courtyard, awnings, sandbags & mesa cliffs
    skyColor = 0x9ac6eb;
    fogColor = 0xe5cca1;
    fogNear = 38;
    fogFar = 165;
    playerSpawn = new THREE.Vector3(0, 0, 22);
    playerYaw = 0;
    bounds = { minX: -27, maxX: 27, minZ: -27, maxZ: 27 };

    addSkyDome(group, textures, '#2c72b8', '#89bce2', '#f3dfb6', '#fff5cc', Math.PI * 0.3);

    group.add(new THREE.HemisphereLight(0xfff4d6, 0x9f7548, 1.15));
    addSunKey(0xfff0c4, 2.85, 24, 34, 16, 48);

    // Rippled desert sand extending far beyond playable walls
    const sandTex = createSandTexture(22);
    const sandBump = createBumpNoiseTexture(22);
    textures.push(sandTex, sandBump);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: sandTex,
        bumpMap: sandBump,
        bumpScale: 0.045,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    shootableMeshes.push(ground);

    // Sun-baked adobe texture & materials
    const adobeTex = createAdobeTexture('#cfa678', 3);
    textures.push(adobeTex);
    const adobeMat = new THREE.MeshStandardMaterial({ map: adobeTex, roughness: 0.88, metalness: 0.02 });
    const adobeDark = new THREE.MeshStandardMaterial({ map: adobeTex, color: 0xb88b5a, roughness: 0.9 });
    const tinTex = createCorrugatedMetalTexture('#7d6752', 4, 2);
    textures.push(tinTex);
    const tinMat = new THREE.MeshStandardMaterial({ map: tinTex, roughness: 0.56, metalness: 0.45 });
    const woodTex = createWoodPlankTexture('#8c623a', 2, 1);
    textures.push(woodTex);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.8 });
    const sandbagMat = std('#a68b61', 0.92, 0.02);

    // Courtyard outer adobe compound walls
    makeBox(group, 58, 4.8, 1.4, 0, 2.4, -28.2, adobeMat, colliders, shootableMeshes);
    makeBox(group, 58, 4.8, 1.4, 0, 2.4, 28.2, adobeMat, colliders, shootableMeshes);
    makeBox(group, 1.4, 4.8, 58, -28.2, 2.4, 0, adobeMat, colliders, shootableMeshes);
    makeBox(group, 1.4, 4.8, 58, 28.2, 2.4, 0, adobeMat, colliders, shootableMeshes);

    // Adobe compound buildings with parapet trim & tin awnings
    const addHouse = (x: number, z: number, w: number, h: number, d: number, awningSide: 'front' | 'left' | 'right') => {
      makeBox(group, w, h, d, x, h / 2, z, adobeMat, colliders, shootableMeshes);
      makeBox(group, w + 0.3, 0.42, d + 0.3, x, h + 0.1, z, adobeDark, colliders, shootableMeshes, { collide: false });
      // Recessed dark window openings
      makeBox(group, 1.4, 1.1, 0.18, x - w * 0.22, h * 0.62, z + d / 2 + 0.05, std('#241c15', 0.85), colliders, shootableMeshes, { collide: false });
      makeBox(group, 1.4, 1.1, 0.18, x + w * 0.22, h * 0.62, z + d / 2 + 0.05, std('#241c15', 0.85), colliders, shootableMeshes, { collide: false });
      if (awningSide === 'front') {
        const aw = makeBox(group, w * 0.86, 0.14, 3.2, x, 3.1, z + d / 2 + 1.5, tinMat, colliders, shootableMeshes, { collide: false });
        aw.rotation.x = 0.2;
      } else if (awningSide === 'left') {
        const aw = makeBox(group, 3.0, 0.14, d * 0.8, x - w / 2 - 1.4, 3.1, z, tinMat, colliders, shootableMeshes, { collide: false });
        aw.rotation.z = 0.2;
      } else {
        const aw = makeBox(group, 3.0, 0.14, d * 0.8, x + w / 2 + 1.4, 3.1, z, tinMat, colliders, shootableMeshes, { collide: false });
        aw.rotation.z = -0.2;
      }
    };
    addHouse(-15, -14, 11, 5.6, 10, 'right');
    addHouse(15.5, -12, 10.5, 6.4, 11, 'left');
    addHouse(-15, 11, 9.5, 4.8, 9.5, 'right');
    addHouse(15, 13, 10, 5.0, 8.5, 'front');

    // Central raised stone fountain / well + sandbag bunkers
    makeBox(group, 4.4, 0.95, 4.4, 0, 0.475, -1, adobeDark, colliders, shootableMeshes);
    makeBox(group, 3.3, 0.12, 3.3, 0, 0.88, -1, std('#38859e', 0.12, 0.25), colliders, shootableMeshes, { collide: false });

    const addSandbagWall = (x: number, z: number, horiz: boolean) => {
      for (let i = -2; i <= 2; i++) {
        for (let row = 0; row < 2; row++) {
          const ox = horiz ? i * 0.82 : 0;
          const oz = horiz ? 0 : i * 0.82;
          const bag = new THREE.Mesh(new THREE.BoxGeometry(horiz ? 0.78 : 0.48, 0.34, horiz ? 0.48 : 0.78), sandbagMat);
          bag.position.set(x + ox + (row % 2) * 0.12, 0.17 + row * 0.32, z + oz);
          bag.castShadow = true;
          group.add(bag);
        }
      }
      colliders.push({
        minX: x - (horiz ? 2.1 : 0.35),
        maxX: x + (horiz ? 2.1 : 0.35),
        minY: 0,
        maxY: 0.9,
        minZ: z - (horiz ? 0.35 : 2.1),
        maxZ: z + (horiz ? 0.35 : 2.1),
      });
    };
    addSandbagWall(-4.5, 9.5, true);
    addSandbagWall(5.5, 6.5, true);
    addSandbagWall(0, -11.5, true);
    addSandbagWall(-7, -2.5, false);

    // Supply crates & oil drums
    [
      [5.5, -2.5, 1.4],
      [6.9, -2.9, 1.05],
      [-5.5, -13, 1.5],
      [7, 14, 1.3],
    ].forEach(([cx, cz, s]) => {
      makeBox(group, s, s, s, cx, s / 2, cz, woodMat, colliders, shootableMeshes);
    });

    // Palm oasis trees
    [
      [-7.5, 16.5],
      [8.5, -20.5],
      [-4.2, -20.8],
      [21, 2],
    ].forEach(([tx, tz]) => addPalmTree(group, tx, tz, colliders, shootableMeshes));

    // Distant towering red-ochre desert mesa cliffs
    const mesaMat = std('#ab6f44', 0.94, 0.02);
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = 78 + (i % 3) * 16;
      const h = 14 + (i % 4) * 8;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(8 + (i % 3) * 4, 14 + (i % 3) * 6, h, 7), mesaMat);
      m.position.set(Math.cos(ang) * dist, h / 2 - 1, Math.sin(ang) * dist);
      m.rotation.y = i * 0.6;
      group.add(m);
    }

    dummySpawns.push(
      { pos: new THREE.Vector3(-4, 0, 12), yaw: 0.2 },
      { pos: new THREE.Vector3(5, 0, 11), yaw: -0.3 },
      { pos: new THREE.Vector3(-5, 0, 2), yaw: 0.5 },
      { pos: new THREE.Vector3(5, 0, 0), yaw: -0.4 },
      { pos: new THREE.Vector3(0, 0, -7), yaw: 0 },
      { pos: new THREE.Vector3(-6, 0, -9), yaw: 0.3 },
      { pos: new THREE.Vector3(6, 0, -9), yaw: -0.35 },
      { pos: new THREE.Vector3(0, 0, -16), yaw: 0 },
      { pos: new THREE.Vector3(-12, 0, 1), yaw: 0.9 },
      { pos: new THREE.Vector3(12, 0, 1), yaw: -0.9 },
      { pos: new THREE.Vector3(0, 0, -23), yaw: 0 }
    );
  } else if (mapId === 'baseplate') {
    // SANDBOX: Baseplate — Classic expansive tiled studio grid with physics test blocks & ramps
    skyColor = 0x8bc2f2;
    fogColor = 0xdbeaf8;
    fogNear = 52;
    fogFar = 170;
    playerSpawn = new THREE.Vector3(0, 0, 18);
    playerYaw = 0;
    bounds = { minX: -38, maxX: 38, minZ: -38, maxZ: 38 };

    addSkyDome(group, textures, '#3678c4', '#8cc2ef', '#eaf2fa', '#fff7d6', Math.PI * 0.22);
    group.add(new THREE.HemisphereLight(0xf6faff, 0x767c85, 1.2));
    addSunKey(0xfff4d6, 2.35, 28, 42, 22, 56);

    const bpTex = createBaseplateGridTexture();
    bpTex.repeat.set(14, 14);
    textures.push(bpTex);
    const bpFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.56, metalness: 0.08 })
    );
    bpFloor.rotation.x = -Math.PI / 2;
    bpFloor.receiveShadow = true;
    group.add(bpFloor);
    shootableMeshes.push(bpFloor);

    // Subtle extended horizon plate
    const outerPlate = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), std('#6a727d', 0.85));
    outerPlate.rotation.x = -Math.PI / 2;
    outerPlate.position.y = -0.06;
    group.add(outerPlate);

    // Low perimeter curb with orange safety corners
    const curbMat = std('#4f5661', 0.72, 0.14);
    const accentMat = std('#e85d04', 0.5, 0.16);
    makeBox(group, 80, 0.65, 0.8, 0, 0.325, -39.6, curbMat, colliders, shootableMeshes);
    makeBox(group, 80, 0.65, 0.8, 0, 0.325, 39.6, curbMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 0.65, 80, -39.6, 0.325, 0, curbMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 0.65, 80, 39.6, 0.325, 0, curbMat, colliders, shootableMeshes);

    // Geometric concrete test blocks, stepped pyramid, and ragdoll tumble ramps
    const blockA = std('#b5bdc7', 0.62, 0.1);
    const blockB = std('#858f9c', 0.66, 0.12);
    makeBox(group, 6, 1.2, 6, -14, 0.6, -10, blockA, colliders, shootableMeshes);
    makeBox(group, 4, 2.2, 4, -14, 1.7, -10, blockB, colliders, shootableMeshes);
    makeBox(group, 2, 3.2, 2, -14, 2.9, -10, accentMat, colliders, shootableMeshes);

    // Stair stack & angled chute ramp
    for (let s = 0; s < 5; s++) {
      makeBox(group, 4.4, 0.55 * (s + 1), 1.35, 13, 0.275 * (s + 1), -6 - s * 1.35, blockA, colliders, shootableMeshes);
    }
    const tumbleRamp = makeBox(group, 4.8, 0.35, 8.6, 13, 1.45, -16.8, blockB, colliders, shootableMeshes, { collide: false });
    tumbleRamp.rotation.x = 0.34;

    // Cover walls for shootout tests
    makeBox(group, 5.5, 1.35, 0.7, -6, 0.675, 4, blockB, colliders, shootableMeshes);
    makeBox(group, 5.5, 1.35, 0.7, 6, 0.675, 4, blockB, colliders, shootableMeshes);
    makeBox(group, 0.7, 1.65, 5.5, 0, 0.825, -12, accentMat, colliders, shootableMeshes);

    dummySpawns.push(
      { pos: new THREE.Vector3(-8, 0, -2), yaw: 0.2 },
      { pos: new THREE.Vector3(-3, 0, -4), yaw: 0.05 },
      { pos: new THREE.Vector3(3, 0, -4), yaw: -0.05 },
      { pos: new THREE.Vector3(8, 0, -2), yaw: -0.2 },
      { pos: new THREE.Vector3(0, 0, -8), yaw: 0 },
      { pos: new THREE.Vector3(-12, 0, 6), yaw: 0.5 },
      { pos: new THREE.Vector3(12, 0, 6), yaw: -0.5 },
      { pos: new THREE.Vector3(-5, 0, -16), yaw: 0.1 },
      { pos: new THREE.Vector3(5, 0, -16), yaw: -0.1 },
      { pos: new THREE.Vector3(0, 0, 2), yaw: 0 }
    );
  } else if (mapId === 'grassy') {
    // SANDBOX: Grassy Field — Lush sunlit meadow with fences, boulders, pine forest ring & wildflowers
    skyColor = 0x7cb8ec;
    fogColor = 0xcde3cf;
    fogNear = 44;
    fogFar = 165;
    playerSpawn = new THREE.Vector3(0, 0, 20);
    playerYaw = 0;
    bounds = { minX: -36, maxX: 36, minZ: -36, maxZ: 36 };

    addSkyDome(group, textures, '#2e72bd', '#7ebae6', '#f2e8cc', '#ffebad', Math.PI * 0.35);
    group.add(new THREE.HemisphereLight(0xf6f9ff, 0x3b592c, 1.15));
    addSunKey(0xffeab8, 2.55, -26, 28, -22, 54);

    const grassTex = createGrassTexture(22);
    const grassBump = createBumpNoiseTexture(22);
    textures.push(grassTex, grassBump);
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: grassTex,
        bumpMap: grassBump,
        bumpScale: 0.032,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.receiveShadow = true;
    group.add(meadow);
    shootableMeshes.push(meadow);

    // Subtle dirt path curving through center
    const pathMat = std('#9c825f', 0.94, 0.02);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 72), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.015, 0);
    path.receiveShadow = true;
    group.add(path);

    // Sunbeams slanting across the meadow
    addGodRay(group, textures, -8, 12, -14, 14, 34, 0.1, 0.35, -0.62, '255, 232, 165', 0.28);
    addGodRay(group, textures, 6, 12, -26, 12, 30, 0.1, 0.35, -0.62, '255, 232, 165', 0.22);

    // Wooden split-rail fences bounding sides
    const fenceTex = createWoodPlankTexture('#7c5a3b', 2, 1);
    textures.push(fenceTex);
    const fenceMat = new THREE.MeshStandardMaterial({ map: fenceTex, roughness: 0.86 });
    for (let z = -34; z <= 34; z += 4.2) {
      for (const side of [-35.5, 35.5]) {
        makeBox(group, 0.22, 1.35, 0.22, side, 0.675, z, fenceMat, colliders, shootableMeshes, { collide: false });
      }
    }
    for (const side of [-35.5, 35.5]) {
      makeBox(group, 0.14, 0.12, 70, side, 1.05, 0, fenceMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 0.14, 0.12, 70, side, 0.55, 0, fenceMat, colliders, shootableMeshes, { collide: false });
    }

    // Scattered natural boulders
    const rockMat = std('#72767a', 0.88, 0.04);
    [
      [-12, -8, 1.8],
      [-10.2, -7.2, 1.1],
      [14, -12, 2.2],
      [16, 5, 1.4],
      [-17, 10, 1.9],
      [8, -24, 2.5],
    ].forEach(([rx, rz, rs]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
      rock.position.set(rx, rs * 0.55, rz);
      rock.rotation.set(rx, rz, 0.2);
      rock.scale.set(1.2, 0.82, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
      shootableMeshes.push(rock);
      colliders.push({
        minX: rx - rs * 0.9,
        maxX: rx + rs * 0.9,
        minY: 0,
        maxY: rs * 1.1,
        minZ: rz - rs * 0.85,
        maxZ: rz + rs * 0.85,
      });
    });

    // InstancedMesh pine forest ring around meadow edge (high FPS, lush depth!)
    const treeCount = 68;
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.8, 6);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, std('#5e412a', 0.92), treeCount);
    const crownGeo = new THREE.ConeGeometry(2.1, 5.4, 7);
    const crownInst = new THREE.InstancedMesh(crownGeo, std('#27592c', 0.82), treeCount);
    const crownTopGeo = new THREE.ConeGeometry(1.5, 4.0, 7);
    const crownTopInst = new THREE.InstancedMesh(crownTopGeo, std('#336e38', 0.78), treeCount);
    const to = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / treeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const dist = 41 + Math.random() * 24;
      const s = 0.85 + Math.random() * 0.65;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      to.position.set(tx, 1.4 * s, tz);
      to.scale.set(s, s, s);
      to.rotation.set(0, Math.random() * 6, 0);
      to.updateMatrix();
      trunkInst.setMatrixAt(i, to.matrix);

      to.position.set(tx, 4.1 * s, tz);
      to.updateMatrix();
      crownInst.setMatrixAt(i, to.matrix);

      to.position.set(tx, 6.2 * s, tz);
      to.updateMatrix();
      crownTopInst.setMatrixAt(i, to.matrix);
    }
    group.add(trunkInst, crownInst, crownTopInst);

    // Wildflower dots via InstancedMesh
    const flowerCount = 140;
    const fGeo = new THREE.BoxGeometry(0.18, 0.14, 0.18);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const flowers = new THREE.InstancedMesh(fGeo, fMat, flowerCount);
    const fc = new THREE.Color();
    const flowerPalette = [0xfef08a, 0xffffff, 0xfca5a5, 0x93c5fd, 0xfdba74];
    for (let i = 0; i < flowerCount; i++) {
      const fx = (Math.random() - 0.5) * 66;
      const fz = (Math.random() - 0.5) * 66;
      if (Math.abs(fx) < 2.8) continue;
      to.position.set(fx, 0.08, fz);
      to.scale.setScalar(0.8 + Math.random() * 0.6);
      to.rotation.set(0, Math.random() * 3, 0);
      to.updateMatrix();
      flowers.setMatrixAt(i, to.matrix);
      flowers.setColorAt(i, fc.setHex(flowerPalette[i % flowerPalette.length]));
    }
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    group.add(flowers);

    dummySpawns.push(
      { pos: new THREE.Vector3(-8, 0, 8), yaw: 0.4 },
      { pos: new THREE.Vector3(7, 0, 9), yaw: -0.3 },
      { pos: new THREE.Vector3(-5, 0, 0), yaw: 0.2 },
      { pos: new THREE.Vector3(6, 0, -2), yaw: -0.2 },
      { pos: new THREE.Vector3(0, 0, -9), yaw: 0 },
      { pos: new THREE.Vector3(-12, 0, -14), yaw: 0.6 },
      { pos: new THREE.Vector3(11, 0, -14), yaw: -0.5 },
      { pos: new THREE.Vector3(-3, 0, -18), yaw: 0.1 },
      { pos: new THREE.Vector3(4, 0, -19), yaw: -0.1 },
      { pos: new THREE.Vector3(-18, 0, 2), yaw: 1.0 },
      { pos: new THREE.Vector3(18, 0, -4), yaw: -1.0 },
      { pos: new THREE.Vector3(0, 0, 6), yaw: 0 }
    );
  } else if (mapId === 'testzone') {
    // SANDBOX: Test Zone — Proving ground with hazard lanes, giant calibration walls & ballistic glass
    skyColor = 0x76b0e4;
    fogColor = 0xd2e1ee;
    fogNear = 42;
    fogFar = 148;
    playerSpawn = new THREE.Vector3(0, 0, 20);
    playerYaw = 0;
    bounds = { minX: -28, maxX: 28, minZ: -28, maxZ: 28 };

    addSkyDome(group, textures, '#2c69ad', '#7eb0db', '#e2ebf4', '#fff5cc', Math.PI * 0.4);
    group.add(new THREE.HemisphereLight(0xf4f8ff, 0x626770, 1.2));
    addSunKey(0xfff1cc, 2.5, 22, 34, 18, 48);

    const floorTex = createConcreteTexture('#7c818a', 14, true);
    const floorBump = createBumpNoiseTexture(14);
    textures.push(floorTex, floorBump);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: floorBump,
        bumpScale: 0.024,
        roughness: 0.5,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Hazard stripe lanes on floor
    const hazardTex = createHazardStripeTexture(10, 1);
    textures.push(hazardTex);
    const hazMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.55 });
    makeBox(group, 52, 0.03, 1.0, 0, 0.015, 6, hazMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 52, 0.03, 1.0, 0, 0.015, -14, hazMat, colliders, shootableMeshes, { collide: false, shadow: false });

    // Giant black-and-white numbered Calibration Walls
    const calTex = createCalibrationWallTexture();
    textures.push(calTex);
    const calMat = new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.65, metalness: 0.06 });
    makeBox(group, 30, 8.5, 1.2, 0, 4.25, -26.5, calMat, colliders, shootableMeshes);
    makeBox(group, 14, 6.2, 1.2, -18, 3.1, -18, calMat, colliders, shootableMeshes);
    makeBox(group, 14, 6.2, 1.2, 18, 3.1, -18, calMat, colliders, shootableMeshes);

    // Low concrete side perimeter walls
    const wallMat = std('#636872', 0.72, 0.12);
    makeBox(group, 60, 3.2, 1, 0, 1.6, 29, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 3.2, 60, -29, 1.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 3.2, 60, 29, 1.6, 0, wallMat, colliders, shootableMeshes);

    // Translucent armored ballistic glass observation dividers
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaad8f5,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
    });
    const steelMat = std('#262b33', 0.36, 0.85);
    [-9, 9].forEach((gx) => {
      makeBox(group, 5.2, 2.5, 0.16, gx, 1.25, 2, glassMat, colliders, shootableMeshes, { shadow: false });
      makeBox(group, 5.4, 0.2, 0.32, gx, 2.56, 2, steelMat, colliders, shootableMeshes, { collide: false });
      makeBox(group, 5.4, 0.22, 0.38, gx, 0.11, 2, steelMat, colliders, shootableMeshes, { collide: false });
    });

    // Concrete drop platform & ramp for ragdoll physics launches
    makeBox(group, 7.5, 3.4, 5.5, -18, 1.7, 4, wallMat, colliders, shootableMeshes);
    const chute = makeBox(group, 3.8, 0.35, 7.6, -12.6, 1.7, 4, hazMat, colliders, shootableMeshes, { collide: false });
    chute.rotation.z = -0.45;

    // Swinging reactive steel plates
    const plateMat = std('#d0d6de', 0.22, 0.92);
    [
      { x: -6, z: -18, amp: 2.2, speed: 1.5, pts: 25 },
      { x: 0, z: -20, amp: 0, speed: 0, pts: 50 },
      { x: 6, z: -18, amp: 2.4, speed: 1.8, pts: 25 },
    ].forEach((sc, idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sc.x, 0, sc.z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.16), steelMat);
      post.position.y = 0.725;
      pivot.add(post);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 12), plateMat.clone());
      plate.rotation.x = Math.PI / 2;
      plate.position.y = 1.62;
      plate.castShadow = true;
      pivot.add(plate);
      group.add(pivot);
      const tgt: SteelTarget = {
        mesh: plate,
        pivot,
        hitTimer: 0,
        baseX: sc.x,
        moveAmp: sc.amp,
        moveSpeed: sc.speed,
        phase: idx * 1.5,
        points: sc.pts,
      };
      plate.userData = { steelTarget: tgt };
      steelTargets.push(tgt);
      shootableMeshes.push(plate);
    });

    dummySpawns.push(
      { pos: new THREE.Vector3(-4, 0, 10), yaw: 0.15 },
      { pos: new THREE.Vector3(4, 0, 10), yaw: -0.15 },
      { pos: new THREE.Vector3(0, 0, 2), yaw: 0 },
      { pos: new THREE.Vector3(-12, 0, -4), yaw: 0.4 },
      { pos: new THREE.Vector3(12, 0, -4), yaw: -0.4 },
      { pos: new THREE.Vector3(-4, 0, -9), yaw: 0.1 },
      { pos: new THREE.Vector3(4, 0, -9), yaw: -0.1 },
      { pos: new THREE.Vector3(0, 0, -15), yaw: 0 },
      { pos: new THREE.Vector3(17, 0, 8), yaw: -0.7 },
      { pos: new THREE.Vector3(-18, 3.4, 4), yaw: 1.4 }
    );
  } else {
    // Subway Station
    skyColor = 0x0e131b;
    fogColor = 0x151e29;
    fogNear = 20;
    fogFar = 84;
    playerSpawn = new THREE.Vector3(-4, 0, 20.2);
    playerYaw = 0;
    bounds = { minX: -11, maxX: 8.5, minZ: -26, maxZ: 26 };

    group.add(new THREE.HemisphereLight(0x98c8f8, 0x262c36, 1.05));
    addSunKey(0xdaf0ff, 1.85, -3, 18, 6, 36);

    // Glossy tiled platform floor with bump map
    const pTex = createConcreteTexture('#626870', 12, true);
    const pBump = createBumpNoiseTexture(12);
    textures.push(pTex, pBump);
    const platform = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 58),
      new THREE.MeshStandardMaterial({
        map: pTex,
        bumpMap: pBump,
        bumpScale: 0.02,
        roughness: 0.28,
        metalness: 0.14,
      })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.set(-4, 0, 0);
    platform.receiveShadow = true;
    group.add(platform);
    shootableMeshes.push(platform);

    // Raised bright yellow tactile platform edge strip
    makeBox(group, 0.78, 0.06, 58, 3.6, 0.03, 0, std('#f0b90b', 0.55, 0.1), colliders, shootableMeshes, { collide: false });

    // Recessed gravel track bed + dual steel rails + wooden sleepers (InstancedMesh)
    const trackFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 64), std('#212328', 0.92, 0.1));
    trackFloor.rotation.x = -Math.PI / 2;
    trackFloor.position.set(10, -1.2, 0);
    group.add(trackFloor);

    const railMat = std('#9ea8b4', 0.24, 0.92);
    makeBox(group, 0.12, 0.18, 62, 6.9, -1.04, 0, railMat, colliders, shootableMeshes, { collide: false, shadow: false });
    makeBox(group, 0.12, 0.18, 62, 8.3, -1.04, 0, railMat, colliders, shootableMeshes, { collide: false, shadow: false });

    const sleeperGeo = new THREE.BoxGeometry(2.6, 0.14, 0.3);
    const sleeperMat = std('#4d3927', 0.92, 0.04);
    const sleeperCount = 46;
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    const so = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      so.position.set(7.6, -1.14, -27 + i * 1.2);
      so.updateMatrix();
      sleepers.setMatrixAt(i, so.matrix);
    }
    sleepers.computeBoundingSphere();
    group.add(sleepers);

    // Glossy subway-tiled outer walls + station stripe band
    const subTex = createSubwayTileTexture('#6c7480', 12, 3);
    textures.push(subTex);
    const wallMat = new THREE.MeshStandardMaterial({ map: subTex, roughness: 0.32, metalness: 0.16 });
    makeBox(group, 1, 7.6, 58, -12, 3.8, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 8.6, 58, 15.5, 3.1, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 0.12, 0.65, 57, -11.45, 4.15, 0, std('#e85d04', 0.45, 0.15), colliders, shootableMeshes, { collide: false });
    makeBox(group, 28, 8.8, 1, 1.8, 3.5, -28.5, std('#181c22', 0.9), colliders, shootableMeshes);
    makeBox(group, 28, 8.8, 1, 1.8, 3.5, 28.5, std('#181c22', 0.9), colliders, shootableMeshes);

    // Curved vaulted concrete tunnel ceiling with spaced structural rib arches
    const vaultMat = std('#262d38', 0.78, 0.18, undefined, 0);
    const archGeo = new THREE.CylinderGeometry(14.2, 14.2, 58, 14, 1, true, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const tunnelVault = new THREE.Mesh(archGeo, new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.82, side: THREE.BackSide }));
    tunnelVault.position.set(1.8, 5.2, 0);
    tunnelVault.scale.set(1, 0.42, 1);
    group.add(tunnelVault);

    const colMat = std('#2b323d', 0.4, 0.82);
    for (let z = -22; z <= 22; z += 9) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(13.9, 0.34, 6, 16, Math.PI), colMat);
      rib.position.set(1.8, 5.2, z);
      rib.scale.set(1, 0.42, 1);
      group.add(rib);
    }

    // Glowing cyan-white ceiling fluorescent lights + soft light shafts
    const lampMat = std('#e6f6ff', 0.14, 0.1, '#7dd3fc', 2.0);
    for (let z = -22; z <= 22; z += 9) {
      makeBox(group, 3.8, 0.14, 0.56, -4, 7.65, z, lampMat, colliders, shootableMeshes, { collide: false, shadow: false });
      addGodRay(group, textures, -4, 4.2, z, 3.8, 7.0, 0, 0, 0, '150, 215, 255', 0.16);
    }

    // Station signs & glowing WAY OUT exit sign
    const stationSignTex = createSignTexture('METRO CENTER', '#11151d', '#ffffff', '#e85d04');
    textures.push(stationSignTex);
    for (const sz of [-12, 8]) {
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 1.05, 5.2),
        new THREE.MeshStandardMaterial({ map: stationSignTex, roughness: 0.32 })
      );
      s.position.set(-11.35, 3.3, sz);
      group.add(s);
    }
    const exitTex = createSignTexture('WAY OUT', '#11181c', '#d1fae5', '#10b981');
    textures.push(exitTex);
    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.72, 0.16),
      new THREE.MeshStandardMaterial({ map: exitTex, roughness: 0.25, emissive: 0x10b981, emissiveIntensity: 0.35 })
    );
    exitSign.position.set(-7.4, 4.8, -22.2);
    group.add(exitSign);

    // Steel columns with riveted bases, slatted wood benches & fare turnstiles
    for (let z = -18; z <= 18; z += 9) {
      makeBox(group, 0.68, 8.2, 0.68, -2.5, 4.1, z, colMat, colliders, shootableMeshes);
      makeBox(group, 0.96, 0.45, 0.96, -2.5, 0.225, z, vaultMat, colliders, shootableMeshes, { collide: false });
    }
    const benchWoodTex = createWoodPlankTexture('#755032', 2, 1);
    textures.push(benchWoodTex);
    const benchMat = new THREE.MeshStandardMaterial({ map: benchWoodTex, roughness: 0.65 });
    [-12, 4, 15].forEach((bz) => {
      addSlattedBench(group, -9.2, bz, false, benchMat, colMat, colliders, shootableMeshes);
    });
    for (let i = 0; i < 4; i++) {
      makeBox(group, 0.35, 1.12, 1.15, -9.5 + i * 1.45, 0.56, -22, colMat, colliders, shootableMeshes);
      makeBox(group, 0.22, 0.12, 0.08, -9.5 + i * 1.45, 0.92, -21.4, std('#10b981', 0.2, 0.1, '#10b981', 1.6), colliders, shootableMeshes, { collide: false, shadow: false });
    }

    // Detailed parked silver & safety-orange subway car
    const trainBody = std('#b5bcc4', 0.28, 0.78);
    const orangeStripe = std('#e85d04', 0.4, 0.24);
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x2a3b4f,
      roughness: 0.08,
      metalness: 0.65,
      emissive: 0x1e2c3d,
      emissiveIntensity: 0.35,
    });
    makeBox(group, 3.16, 3.25, 24.4, 7.6, 0.92, -4, trainBody, colliders, shootableMeshes);
    makeBox(group, 3.24, 0.44, 24.45, 7.6, 0.38, -4, orangeStripe, colliders, shootableMeshes, { collide: false });
    // Roof AC pods & undercarriage bogies
    for (const rz of [-10, -2, 4]) {
      makeBox(group, 2.2, 0.42, 3.4, 7.6, 2.75, rz, colMat, colliders, shootableMeshes, { collide: false });
    }
    for (const wz of [-11, 3]) {
      makeBox(group, 2.5, 0.65, 3.2, 7.6, -0.82, wz, std('#181a1f', 0.7, 0.5), colliders, shootableMeshes, { collide: false });
    }
    for (let z = -13; z <= 5; z += 3.2) {
      makeBox(group, 0.1, 1.05, 2.05, 6.0, 1.4, z, winMat, colliders, shootableMeshes, { collide: false });
    }
    // Sloped front window frame & glowing twin headlights + amber marker lights
    makeBox(group, 2.2, 1.1, 0.1, 7.6, 1.45, 8.22, winMat, colliders, shootableMeshes, { collide: false });
    const headlight = std('#fff0c8', 0.15, 0.1, '#ffd470', 2.8);
    makeBox(group, 0.48, 0.34, 0.12, 6.75, 0.62, 8.25, headlight, colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.48, 0.34, 0.12, 8.45, 0.62, 8.25, headlight, colliders, shootableMeshes, { collide: false });
    addGodRay(group, textures, 7.6, 0.4, 12.6, 4.4, 8.5, Math.PI / 2 - 0.12, 0, 0, '255, 224, 150', 0.24);

    dummySpawns.push(
      { pos: new THREE.Vector3(-4, 0, 12), yaw: 0 },
      { pos: new THREE.Vector3(-6.5, 0, 6), yaw: 0.25 },
      { pos: new THREE.Vector3(0.5, 0, 3), yaw: -0.35 },
      { pos: new THREE.Vector3(-5, 0, -2), yaw: 0 },
      { pos: new THREE.Vector3(1.2, 0, -7), yaw: -0.2 },
      { pos: new THREE.Vector3(-7, 0, -10), yaw: 0.4 },
      { pos: new THREE.Vector3(-1, 0, -14), yaw: 0 },
      { pos: new THREE.Vector3(1, 0, -19), yaw: -0.1 },
      { pos: new THREE.Vector3(-6, 0, -18), yaw: 0.2 },
      { pos: new THREE.Vector3(0, 0, 11), yaw: -0.15 },
      { pos: new THREE.Vector3(-8, 0, 1), yaw: 0.6 }
    );
  }

  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  scene.add(group);

  return {
    group,
    colliders,
    shootableMeshes,
    steelTargets,
    dummySpawns,
    playerSpawn,
    playerYaw,
    bounds,
    skyColor,
    fogColor,
    fogNear,
    fogFar,
    textures,
  };
}
