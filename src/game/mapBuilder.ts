import * as THREE from 'three';
import { createCheckerTileTexture, createConcreteTexture, createSignTexture, createTargetTexture } from './textures';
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
  options?: { collide?: boolean; shadow?: boolean; receive?: boolean }
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = options?.shadow ?? true;
  m.receiveShadow = options?.receive ?? true;
  parent.add(m);
  shootables.push(m);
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

function std(color: string | number, roughness = 0.78, metalness = 0.08, emissive?: string | number, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
    flatShading: true,
  });
}

export function buildMap(mapId: MapId, scene: THREE.Scene, shadowQuality: 'low' | 'medium' | 'high', isSoftwareGl: boolean): BuiltMap {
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
    dir.shadow.camera.far = 110;
    dir.shadow.bias = -0.0005;
    dir.shadow.normalBias = 0.025;
    group.add(dir);
  };

  if (mapId === 'range') {
    skyColor = 0x2a3140;
    fogColor = 0x625049;
    fogNear = 26;
    fogFar = 115;
    playerSpawn = new THREE.Vector3(0, 0, 11);
    playerYaw = 0;
    bounds = { minX: -17, maxX: 17, minZ: -5, maxZ: 15 };

    // Golden-hour warm key + cool sky hemi
    group.add(new THREE.HemisphereLight(0x9fb8db, 0x634832, 0.95));
    addSunKey(0xffc07a, 2.3, -18, 22, -26, 38);
    const rim = new THREE.DirectionalLight(0x7aa2d4, 0.65);
    rim.position.set(16, 12, 20);
    group.add(rim);

    // Concrete firing floor + distant sand range berm extending naturally
    const concTex = createConcreteTexture('#585d64', 12, true);
    textures.push(concTex);
    const floorMat = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.85, metalness: 0.05 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 3);
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const dirtMat = std('#6b5a49', 0.95, 0.02);
    const dirt = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), dirtMat);
    dirt.rotation.x = -Math.PI / 2;
    dirt.position.set(0, -0.04, -36);
    dirt.receiveShadow = true;
    group.add(dirt);
    shootableMeshes.push(dirt);

    // Backstop berm & side walls
    makeBox(group, 44, 7.5, 4, 0, 3.75, -56, std('#54473a', 0.94, 0.02), colliders, shootableMeshes);
    makeBox(group, 1.2, 6, 72, -19, 3, -21, std('#3f4650', 0.86, 0.08), colliders, shootableMeshes);
    makeBox(group, 1.2, 6, 72, 19, 3, -21, std('#3f4650', 0.86, 0.08), colliders, shootableMeshes);
    makeBox(group, 40, 5, 1.2, 0, 2.5, 16, std('#363d46', 0.88, 0.06), colliders, shootableMeshes);

    // Overhead shelter & orange safety baffles
    makeBox(group, 39, 0.45, 11, 0, 4.5, 10.5, std('#272c35', 0.72, 0.25), colliders, shootableMeshes, { collide: false });
    const baffleMat = std('#d95b16', 0.62, 0.14);
    for (let z = -6; z >= -42; z -= 12) {
      makeBox(group, 37, 1.35, 0.4, 0, 5.4, z, baffleMat, colliders, shootableMeshes, { collide: false });
    }

    // Firing lane dividers & wooden ammo benches
    const dividerMat = std('#4a515a', 0.84, 0.12);
    const woodMat = std('#7c5233', 0.8, 0.04);
    for (let i = -3; i <= 3; i++) {
      const lx = i * 5;
      if (Math.abs(i) < 3) {
        makeBox(group, 0.22, 2.6, 2.8, lx + 2.5, 1.3, 6.2, dividerMat, colliders, shootableMeshes);
      }
      if (i >= -2 && i <= 2) {
        makeBox(group, 2.6, 0.12, 1.0, lx, 0.92, 6.2, woodMat, colliders, shootableMeshes);
        makeBox(group, 0.14, 0.9, 0.8, lx - 1.1, 0.45, 6.2, std('#22262e', 0.5, 0.5), colliders, shootableMeshes);
        makeBox(group, 0.14, 0.9, 0.8, lx + 1.1, 0.45, 6.2, std('#22262e', 0.5, 0.5), colliders, shootableMeshes);
        // Ammo crate on bench
        makeBox(group, 0.45, 0.26, 0.24, lx + 0.85, 1.11, 6.2, std('#3f4f38', 0.65, 0.2), colliders, shootableMeshes, { collide: false });
      }
    }

    // Distance sign posts (10m, 25m, 50m)
    const distances = [
      { z: -5, label: '10M' },
      { z: -20, label: '25M' },
      { z: -45, label: '50M' },
    ];
    distances.forEach((d) => {
      const t = createSignTexture(d.label, '#161b22', '#f1f3f5', '#e85d04');
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.75, 0.18),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })
      );
      sign.position.set(-16.5, 1.8, d.z);
      sign.rotation.y = Math.PI / 5;
      group.add(sign);
    });

    // Steel reactive plates & paper silhouettes
    const steelMat = std('#b5bcc4', 0.34, 0.88);
    const targetTex = createTargetTexture();
    textures.push(targetTex);
    const paperMat = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.9, side: THREE.DoubleSide });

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
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), std('#232830', 0.55, 0.6));
      post.position.y = 0.675;
      pivot.add(post);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), steelMat.clone());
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

    // Paper target boards
    [-12, -2, 8].forEach((px) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.05), paperMat);
      stand.position.set(px, 1.25, -14);
      stand.castShadow = true;
      group.add(stand);
      shootableMeshes.push(stand);
    });

    // Ballistic ragdoll test dummies placed downrange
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
    skyColor = 0xcad6e2;
    fogColor = 0xcad6e2;
    fogNear = 30;
    fogFar = 100;
    playerSpawn = new THREE.Vector3(0, 0, 21);
    playerYaw = 0;
    bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

    group.add(new THREE.HemisphereLight(0xeef4ff, 0x7c7062, 1.1));
    addSunKey(0xffe6bd, 2.0, 14, 30, 10, 32);

    // Checkered glossy atrium floor
    const tileTex = createCheckerTileTexture('#dbd6cc', '#272c35', 14);
    textures.push(tileTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.28, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Outer walls + storefronts
    const wallMat = std('#d2cec4', 0.85, 0.04);
    makeBox(group, 52, 12, 1, 0, 6, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 52, 12, 1, 0, 6, 25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 12, 52, -25.5, 6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 12, 52, 25.5, 6, 0, wallMat, colliders, shootableMeshes);

    // Second-story balcony overhang
    const railMat = std('#4b5563', 0.35, 0.8);
    makeBox(group, 50, 0.45, 7, 0, 5.2, -21.5, std('#c4bfb4', 0.78, 0.05), colliders, shootableMeshes);
    makeBox(group, 50, 1.1, 0.16, 0, 5.95, -18.1, railMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 7, 0.45, 50, -21.5, 5.2, 0, std('#c4bfb4', 0.78, 0.05), colliders, shootableMeshes);
    makeBox(group, 0.16, 1.1, 50, -18.1, 5.95, 0, railMat, colliders, shootableMeshes, { collide: false });
    makeBox(group, 7, 0.45, 50, 21.5, 5.2, 0, std('#c4bfb4', 0.78, 0.05), colliders, shootableMeshes);
    makeBox(group, 0.16, 1.1, 50, 18.1, 5.95, 0, railMat, colliders, shootableMeshes, { collide: false });

    // Vaulted skylight ribs overhead
    for (let z = -20; z <= 20; z += 8) {
      makeBox(group, 38, 0.5, 0.55, 0, 11.4, z, std('#2c3340', 0.45, 0.72), colliders, shootableMeshes, { collide: false });
    }

    // Storefront signs along sides
    const stores = [
      { x: -24.7, z: -12, ry: Math.PI / 2, name: 'TECH HUB', accent: '#0284c7' },
      { x: -24.7, z: 0, ry: Math.PI / 2, name: 'APEX GEAR', accent: '#e85d04' },
      { x: -24.7, z: 12, ry: Math.PI / 2, name: 'SOLE LAB', accent: '#b91c1c' },
      { x: 24.7, z: -12, ry: -Math.PI / 2, name: 'BREW HOUSE', accent: '#b45309' },
      { x: 24.7, z: 0, ry: -Math.PI / 2, name: 'ARCADE ZONE', accent: '#16a34a' },
      { x: 24.7, z: 12, ry: -Math.PI / 2, name: 'OPTIX', accent: '#6d28d9' },
    ];
    stores.forEach((st) => {
      const t = createSignTexture(st.name, '#151920', '#f1f3f5', st.accent);
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 1.3, 0.2),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })
      );
      sign.position.set(st.x, 3.8, st.z);
      sign.rotation.y = st.ry;
      group.add(sign);
    });

    // Atrium columns
    [-16.5, 16.5].forEach((px) => {
      [-14, -4, 6, 16].forEach((pz) => {
        makeBox(group, 1.1, 11.5, 1.1, px, 5.75, pz, std('#bcb6aa', 0.78, 0.06), colliders, shootableMeshes);
      });
    });

    // Central stone fountain
    const stone = std('#8c887e', 0.85, 0.05);
    makeBox(group, 6.2, 0.85, 6.2, 0, 0.425, 0, stone, colliders, shootableMeshes);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.15, 5.2),
      std('#3885a8', 0.15, 0.15)
    );
    water.position.set(0, 0.86, 0);
    group.add(water);
    makeBox(group, 1.4, 2.2, 1.4, 0, 1.5, 0, stone, colliders, shootableMeshes);

    // Benches & potted low-poly palms
    const benchMat = std('#6e492e', 0.78, 0.05);
    [
      [-7.5, 0],
      [7.5, 0],
      [0, -9],
      [0, 9],
    ].forEach(([bx, bz]) => {
      const horiz = bx === 0;
      makeBox(group, horiz ? 3.2 : 0.9, 0.55, horiz ? 0.9 : 3.2, bx, 0.275, bz, benchMat, colliders, shootableMeshes);
    });

    [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ].forEach(([tx, tz]) => {
      makeBox(group, 1.6, 0.95, 1.6, tx, 0.475, tz, std('#7a4b33', 0.82, 0.04), colliders, shootableMeshes);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.8, 6), std('#6e543c', 0.9));
      trunk.position.set(tx, 2.2, tz);
      trunk.castShadow = true;
      group.add(trunk);
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.4, 6), std('#3f6e45', 0.82));
      leaves.position.set(tx, 3.85, tz);
      leaves.castShadow = true;
      group.add(leaves);
    });

    // Dummies scattered around the mall atrium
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
      { pos: new THREE.Vector3(0, 0, 13), yaw: 0 }
    );
  } else if (mapId === 'grocery') {
    skyColor = 0x1e262e;
    fogColor = 0x26313c;
    fogNear = 18;
    fogFar = 68;
    playerSpawn = new THREE.Vector3(0, 0, 18);
    playerYaw = 0;
    bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };

    group.add(new THREE.HemisphereLight(0xd8ecff, 0x3b424c, 1.0));
    addSunKey(0xe6f4ff, 1.45, 4, 18, 6, 28);

    // Glossy supermarket linoleum floor
    const linTex = createConcreteTexture('#7f8790', 12, true);
    textures.push(linTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      new THREE.MeshStandardMaterial({ map: linTex, roughness: 0.26, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Walls & ceiling with fluorescent strips
    const wallMat = std('#c8cfd6', 0.82, 0.04);
    makeBox(group, 44, 7.2, 0.8, 0, 3.6, -21.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 44, 7.2, 0.8, 0, 3.6, 21.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 7.2, 44, -21.5, 3.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 0.8, 7.2, 44, 21.5, 3.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 44, 0.4, 44, 0, 7.1, 0, std('#2c333d', 0.88, 0.08), colliders, shootableMeshes, { collide: false });

    const lampMat = std('#e8f6ff', 0.2, 0.1, '#bfe6ff', 1.4);
    for (let x = -14; x <= 14; x += 7) {
      for (let z = -12; z <= 12; z += 12) {
        makeBox(group, 0.45, 0.12, 6.2, x, 6.75, z, lampMat, colliders, shootableMeshes, { collide: false, shadow: false });
      }
    }

    // Chilled glass freezer wall on left
    const freezerMat = std('#3b556b', 0.22, 0.42);
    makeBox(group, 1.4, 3.1, 28, -20.2, 1.55, -2, freezerMat, colliders, shootableMeshes);
    const glowDoor = std('#b7e6ff', 0.18, 0.15, '#72c2f0', 0.5);
    for (let z = -13; z <= 9; z += 4.2) {
      makeBox(group, 0.1, 2.2, 3.4, -19.45, 1.6, z, glowDoor, colliders, shootableMeshes, { collide: false });
    }

    // Stocked grocery aisles with colorful low-poly product boxes
    const shelfFrame = std('#d0d4da', 0.55, 0.4);
    const prodColors = ['#c93b2b', '#2b7cc9', '#d99a1e', '#2f8f53', '#d9621e', '#e5e7eb'];
    const prodMats = prodColors.map((c) => std(c, 0.72, 0.05));

    [-11.5, -4.5, 2.5, 9.5].forEach((ax, aisleIdx) => {
      makeBox(group, 1.5, 2.6, 17, ax, 1.3, -4, shelfFrame, colliders, shootableMeshes);
      for (let row = 0; row < 4; row++) {
        const y = 0.55 + row * 0.6;
        for (let z = -11.5; z <= 3.5; z += 1.6) {
          const m = prodMats[(row + Math.abs(Math.floor(z)) + aisleIdx) % prodMats.length];
          makeBox(group, 0.35, 0.38, 1.25, ax - 0.62, y, z, m, colliders, shootableMeshes, { collide: false, shadow: false });
          makeBox(group, 0.35, 0.38, 1.25, ax + 0.62, y, z, m, colliders, shootableMeshes, { collide: false, shadow: false });
        }
      }
      // Hanging aisle sign
      const t = createSignTexture(`AISLE ${aisleIdx + 1}`, '#13171f', '#f1f3f5', '#e85d04');
      textures.push(t);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.65, 0.14),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.48 })
      );
      sign.position.set(ax, 4.3, 4.8);
      group.add(sign);
    });

    // Checkout counters at front
    [-12, -5, 2, 9].forEach((cx) => {
      makeBox(group, 1.3, 1.0, 4.2, cx, 0.5, 11.5, std('#2c333d', 0.48, 0.5), colliders, shootableMeshes);
      makeBox(group, 0.4, 0.35, 0.4, cx, 1.18, 12.6, std('#181c22', 0.4, 0.6), colliders, shootableMeshes, { collide: false });
    });

    // Produce display island on far right
    makeBox(group, 3.2, 1.1, 10, 16.5, 0.55, -3, std('#4a3c2f', 0.85, 0.04), colliders, shootableMeshes);
    makeBox(group, 2.5, 0.4, 3.0, 16.5, 1.25, -6, std('#4b8f42', 0.78), colliders, shootableMeshes, { collide: false });
    makeBox(group, 2.5, 0.4, 3.0, 16.5, 1.25, 0, std('#d97706', 0.78), colliders, shootableMeshes, { collide: false });

    // Shopping carts
    [
      [-15, 14.5],
      [14, 13.5],
    ].forEach(([cx, cz]) => {
      makeBox(group, 0.75, 0.65, 1.1, cx, 0.65, cz, std('#8d97a4', 0.32, 0.85), colliders, shootableMeshes);
    });

    // Dummies inside the grocery aisles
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
    skyColor = 0x1a1c22;
    fogColor = 0x262428;
    fogNear = 20;
    fogFar = 85;
    playerSpawn = new THREE.Vector3(0, 0, 20);
    playerYaw = 0;
    bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

    group.add(new THREE.HemisphereLight(0x8899b8, 0x453528, 0.82));
    addSunKey(0xffb866, 2.1, 18, 26, -12, 34);

    const floorTex = createConcreteTexture('#484d54', 12, true);
    textures.push(floorTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const wallMat = std('#3b4048', 0.86, 0.18);
    makeBox(group, 52, 13, 1, 0, 6.5, -25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 52, 13, 1, 0, 6.5, 25.5, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 13, 52, -25.5, 6.5, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 13, 52, 25.5, 6.5, 0, wallMat, colliders, shootableMeshes);

    // Steel ceiling rafters & hanging sodium lamps
    const beamMat = std('#242933', 0.45, 0.78);
    const bulbMat = std('#ffd08a', 0.2, 0.1, '#ff9d3b', 1.6);
    for (let z = -18; z <= 18; z += 12) {
      makeBox(group, 50, 0.65, 0.55, 0, 11.8, z, beamMat, colliders, shootableMeshes, { collide: false });
      [-12, 0, 12].forEach((x) => {
        makeBox(group, 0.9, 0.25, 0.9, x, 10.6, z, bulbMat, colliders, shootableMeshes, { collide: false, shadow: false });
      });
    }

    // Shipping containers (low-poly corrugated feel)
    makeBox(group, 3.2, 3.2, 9.5, -13, 1.6, -8, std('#8f3028', 0.62, 0.35), colliders, shootableMeshes);
    makeBox(group, 3.2, 3.2, 9.5, -13, 4.8, -8, std('#385772', 0.62, 0.35), colliders, shootableMeshes);
    makeBox(group, 9.5, 3.2, 3.2, 8, 1.6, -12, std('#46593d', 0.64, 0.32), colliders, shootableMeshes);
    makeBox(group, 3.2, 3.2, 9.5, 14, 1.6, 5, std('#2f4f6b', 0.62, 0.35), colliders, shootableMeshes);
    makeBox(group, 8.5, 3.2, 3.2, -9, 1.6, 9, std('#8d6528', 0.65, 0.3), colliders, shootableMeshes);

    // Wooden crates / pallets
    const crateMat = std('#8c633b', 0.85, 0.04);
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

    // Yellow forklift
    makeBox(group, 1.6, 1.1, 2.4, 3.5, 0.7, -5.5, std('#d49a1a', 0.5, 0.35), colliders, shootableMeshes);
    makeBox(group, 1.5, 1.3, 1.3, 3.5, 1.8, -5.1, std('#23272f', 0.5, 0.6), colliders, shootableMeshes);
    makeBox(group, 0.14, 2.4, 0.14, 3.1, 1.4, -6.9, std('#1d2026', 0.4, 0.8), colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.14, 2.4, 0.14, 3.9, 1.4, -6.9, std('#1d2026', 0.4, 0.8), colliders, shootableMeshes, { collide: false });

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
    fogColor = 0xa86b58;
    fogNear = 28;
    fogFar = 140;
    playerSpawn = new THREE.Vector3(0, 0, 16);
    playerYaw = 0;
    bounds = { minX: -18, maxX: 18, minZ: -18, maxZ: 18 };

    group.add(new THREE.HemisphereLight(0xffcba4, 0x312a40, 1.0));
    addSunKey(0xff9b54, 2.45, -28, 16, -24, 30);
    const fill = new THREE.DirectionalLight(0x8899d4, 0.55);
    fill.position.set(18, 14, 18);
    group.add(fill);

    const roofTex = createConcreteTexture('#5b585f', 10, true);
    textures.push(roofTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.88, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    // Parapet walls
    const para = std('#4a4850', 0.86, 0.08);
    makeBox(group, 40, 1.25, 0.8, 0, 0.625, -19.6, para, colliders, shootableMeshes);
    makeBox(group, 40, 1.25, 0.8, 0, 0.625, 19.6, para, colliders, shootableMeshes);
    makeBox(group, 0.8, 1.25, 40, -19.6, 0.625, 0, para, colliders, shootableMeshes);
    makeBox(group, 0.8, 1.25, 40, 19.6, 0.625, 0, para, colliders, shootableMeshes);

    // HVAC units
    makeBox(group, 5.2, 2.4, 3.6, -9.5, 1.2, -5.5, std('#757b84', 0.52, 0.58), colliders, shootableMeshes);
    makeBox(group, 3.6, 2.1, 3.4, 10, 1.05, 3.5, std('#6a7078', 0.56, 0.55), colliders, shootableMeshes);

    // Rooftop water tower
    const towerMat = std('#6b5340', 0.78, 0.14);
    const legsMat = std('#2b303a', 0.5, 0.72);
    [
      [-1.8, -1.8],
      [1.8, -1.8],
      [-1.8, 1.8],
      [1.8, 1.8],
    ].forEach(([lx, lz]) => {
      makeBox(group, 0.25, 4.2, 0.25, 11 + lx, 2.1, -11 + lz, legsMat, colliders, shootableMeshes);
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 10), towerMat);
    tank.position.set(11, 5.8, -11);
    tank.castShadow = true;
    group.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.5, 10), legsMat);
    cap.position.set(11, 8.2, -11);
    group.add(cap);

    // Skylight glass frame
    makeBox(group, 6.2, 0.6, 6.2, -1.5, 0.3, 2, std('#252a33', 0.4, 0.7), colliders, shootableMeshes);
    makeBox(group, 5.4, 0.18, 5.4, -1.5, 0.65, 2, std('#5ba4cf', 0.15, 0.3), colliders, shootableMeshes, { collide: false });

    // Distant low-poly city skyline receding into warm haze (InstancedMesh)
    const cityGeo = new THREE.BoxGeometry(1, 1, 1);
    const cityMat = std('#2a2834', 0.78, 0.22);
    const count = 70;
    const city = new THREE.InstancedMesh(cityGeo, cityMat, count);
    const dummyObj = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const dist = 42 + Math.random() * 58;
      const w = 7 + Math.random() * 12;
      const h = 24 + Math.random() * 68;
      dummyObj.position.set(Math.cos(ang) * dist, -42 + h / 2, Math.sin(ang) * dist);
      dummyObj.scale.set(w, h, w);
      dummyObj.rotation.y = Math.random() * 0.4;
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
  } else {
    // Subway Station
    skyColor = 0x10141a;
    fogColor = 0x141b24;
    fogNear = 18;
    fogFar = 78;
    playerSpawn = new THREE.Vector3(-4, 0, 20);
    playerYaw = 0;
    bounds = { minX: -11, maxX: 8.5, minZ: -26, maxZ: 26 };

    group.add(new THREE.HemisphereLight(0x88b4e6, 0x262a32, 0.85));
    addSunKey(0xcde6ff, 1.5, -4, 16, 4, 34);

    // Tiled platform floor
    const pTex = createConcreteTexture('#595f66', 12, true);
    textures.push(pTex);
    const platform = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 58),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.58, metalness: 0.08 })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.set(-4, 0, 0);
    platform.receiveShadow = true;
    group.add(platform);
    shootableMeshes.push(platform);

    // Yellow tactile edge strip
    makeBox(group, 0.75, 0.06, 58, 3.6, 0.03, 0, std('#eab308', 0.65, 0.08), colliders, shootableMeshes, { collide: false });

    // Recessed track bed
    const trackFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 64), std('#1e2126', 0.92, 0.1));
    trackFloor.rotation.x = -Math.PI / 2;
    trackFloor.position.set(10, -1.2, 0);
    group.add(trackFloor);

    // Outer walls + vaulted ceiling
    const wallMat = std('#4d5560', 0.75, 0.08);
    makeBox(group, 1, 7.2, 58, -12, 3.6, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 1, 8.2, 58, 15.5, 3, 0, wallMat, colliders, shootableMeshes);
    makeBox(group, 28, 1, 58, 1.8, 7.4, 0, std('#252b34', 0.88, 0.12), colliders, shootableMeshes, { collide: false });
    makeBox(group, 28, 8.5, 1, 1.8, 3.5, -28.5, std('#181c22', 0.9), colliders, shootableMeshes);
    makeBox(group, 28, 8.5, 1, 1.8, 3.5, 28.5, std('#181c22', 0.9), colliders, shootableMeshes);

    // Ceiling fluorescent lights
    const lampMat = std('#d9f2ff', 0.2, 0.1, '#7dd3fc', 1.4);
    for (let z = -22; z <= 22; z += 9) {
      makeBox(group, 3.6, 0.14, 0.55, -4, 6.7, z, lampMat, colliders, shootableMeshes, { collide: false, shadow: false });
    }

    // Steel columns + benches + turnstiles
    const colMat = std('#2b313a', 0.48, 0.74);
    for (let z = -18; z <= 18; z += 9) {
      makeBox(group, 0.65, 7, 0.65, -2.5, 3.5, z, colMat, colliders, shootableMeshes);
    }
    [-12, 4, 15].forEach((bz) => {
      makeBox(group, 0.8, 0.52, 3.2, -9.2, 0.26, bz, std('#6d4c31', 0.78), colliders, shootableMeshes);
    });
    for (let i = 0; i < 4; i++) {
      makeBox(group, 0.35, 1.1, 1.1, -9.5 + i * 1.4, 0.55, -22, colMat, colliders, shootableMeshes);
    }

    // Parked matte silver & orange subway train car
    const trainBody = std('#9ea5ae', 0.42, 0.62);
    const orangeStripe = std('#e85d04', 0.48, 0.2);
    makeBox(group, 3.1, 3.2, 24, 7.6, 0.9, -4, trainBody, colliders, shootableMeshes);
    makeBox(group, 3.18, 0.42, 24.05, 7.6, 0.4, -4, orangeStripe, colliders, shootableMeshes, { collide: false });
    const winMat = std('#1c2430', 0.16, 0.8);
    for (let z = -13; z <= 5; z += 3.2) {
      makeBox(group, 0.1, 1.0, 2.0, 6.02, 1.4, z, winMat, colliders, shootableMeshes, { collide: false });
    }
    const headlight = std('#ffe7b3', 0.2, 0.1, '#ffd470', 2.0);
    makeBox(group, 0.45, 0.32, 0.1, 6.8, 0.65, 8.05, headlight, colliders, shootableMeshes, { collide: false });
    makeBox(group, 0.45, 0.32, 0.1, 8.4, 0.65, 8.05, headlight, colliders, shootableMeshes, { collide: false });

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
