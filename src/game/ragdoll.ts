import * as THREE from 'three';
import { createBloodPoolTexture, createBloodSplatTexture } from './textures';
import type { GoreLevel } from './types';

export interface AABBCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export type BodyZone = 'head' | 'chest' | 'stomach' | 'armL' | 'armR' | 'legL' | 'legR';

interface VerletNode {
  pos: THREE.Vector3;
  old: THREE.Vector3;
  mass: number;
  radius: number;
}

interface DistanceConstraint {
  a: number;
  b: number;
  length: number;
  active: boolean;
}

interface SegmentVisual {
  name: BodyZone;
  nodeA: number;
  nodeB: number;
  mesh: THREE.Mesh;
  baseLength: number;
  hp: number;
  maxHp: number;
  detached: boolean;
  stumpMesh?: THREE.Mesh;
}

interface GibChunk {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
  bleedTimer: number;
}

interface BloodDrop {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  life: number;
  isMist: boolean;
}

interface BloodPool {
  mesh: THREE.Mesh;
  targetScale: number;
  scale: number;
  growSpeed: number;
  sourceNodeIdx: number;
  dummy: RagdollDummy;
}

const NODE_PELVIS = 0;
const NODE_SPINE = 1;
const NODE_HEAD = 2;
const NODE_SHOULDER_L = 3;
const NODE_SHOULDER_R = 4;
const NODE_ELBOW_L = 5;
const NODE_ELBOW_R = 6;
const NODE_HAND_L = 7;
const NODE_HAND_R = 8;
const NODE_KNEE_L = 9;
const NODE_KNEE_R = 10;
const NODE_FOOT_L = 11;
const NODE_FOOT_R = 12;

const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();

const DUMMY_OUTFITS = [
  { shirt: '#7d838b', pants: '#343a44', head: '#d8b498' },
  { shirt: '#b4482a', pants: '#2c3138', head: '#d4a373' },
  { shirt: '#3a5a40', pants: '#2b2d34', head: '#c69978' },
  { shirt: '#2b4f78', pants: '#252930', head: '#e0bc9d' },
  { shirt: '#a9916d', pants: '#393d44', head: '#b88662' },
];

export class RagdollDummy {
  public readonly id: number;
  public readonly group = new THREE.Group();
  public readonly nodes: VerletNode[] = [];
  public readonly constraints: DistanceConstraint[] = [];
  public readonly segments: SegmentVisual[] = [];
  public readonly hitMeshes: THREE.Mesh[] = [];
  public isAlive = true;
  public isRagdoll = false;
  public health = 100;
  public maxHealth = 100;
  public bleedTimer = 0;
  public lastHitZone: BodyZone = 'chest';
  public hitFlash = 0;
  private spawnPos: THREE.Vector3;
  private yaw: number;
  private limbMatShirt: THREE.MeshStandardMaterial;
  private limbMatPants: THREE.MeshStandardMaterial;
  private headMat: THREE.MeshStandardMaterial;
  private boneMat: THREE.MeshStandardMaterial;
  private fleshMat: THREE.MeshStandardMaterial;
  private woundMeshes: THREE.Mesh[] = [];
  private maxWounds = 14;
  private detachedHeadMesh: THREE.Mesh | null = null;
  private headAttached = true;

  constructor(id: number, pos: THREE.Vector3, yaw = 0, outfitIdx = 0) {
    this.id = id;
    this.spawnPos = pos.clone();
    this.yaw = yaw;
    const outfit = DUMMY_OUTFITS[outfitIdx % DUMMY_OUTFITS.length];

    this.limbMatShirt = new THREE.MeshStandardMaterial({
      color: outfit.shirt,
      roughness: 0.84,
      metalness: 0.04,
      flatShading: true,
    });
    this.limbMatPants = new THREE.MeshStandardMaterial({
      color: outfit.pants,
      roughness: 0.86,
      metalness: 0.04,
      flatShading: true,
    });
    this.headMat = new THREE.MeshStandardMaterial({
      color: outfit.head,
      roughness: 0.72,
      metalness: 0.02,
      flatShading: true,
    });
    this.boneMat = new THREE.MeshStandardMaterial({
      color: '#e5ddd0',
      roughness: 0.65,
      metalness: 0.04,
    });
    this.fleshMat = new THREE.MeshStandardMaterial({
      color: '#6e080c',
      roughness: 0.35,
      metalness: 0.08,
      emissive: '#280204',
      emissiveIntensity: 0.45,
    });

    this.initSkeleton();
    this.buildVisuals();
    this.syncMeshes();
  }

  private toWorld(lx: number, ly: number, lz: number): THREE.Vector3 {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    return new THREE.Vector3(
      this.spawnPos.x + lx * c + lz * s,
      this.spawnPos.y + ly,
      this.spawnPos.z - lx * s + lz * c
    );
  }

  private initSkeleton(): void {
    const addNode = (x: number, y: number, z: number, mass: number, radius: number) => {
      const p = this.toWorld(x, y, z);
      this.nodes.push({ pos: p.clone(), old: p.clone(), mass, radius });
    };

    addNode(0, 0.94, 0, 2.2, 0.14); // 0 pelvis
    addNode(0, 1.38, 0, 2.4, 0.16); // 1 spine/chest
    addNode(0, 1.72, 0, 1.1, 0.13); // 2 head
    addNode(-0.26, 1.4, 0, 0.9, 0.085); // 3 shoulder L
    addNode(0.26, 1.4, 0, 0.9, 0.085); // 4 shoulder R
    addNode(-0.34, 1.11, 0.04, 0.7, 0.075); // 5 elbow L
    addNode(0.34, 1.11, 0.04, 0.7, 0.075); // 6 elbow R
    addNode(-0.36, 0.84, 0.08, 0.5, 0.065); // 7 hand L
    addNode(0.36, 0.84, 0.08, 0.5, 0.065); // 8 hand R
    addNode(-0.13, 0.51, 0.02, 1.0, 0.09); // 9 knee L
    addNode(0.13, 0.51, 0.02, 1.0, 0.09); // 10 knee R
    addNode(-0.13, 0.09, 0.04, 0.8, 0.085); // 11 foot L
    addNode(0.13, 0.09, 0.04, 0.8, 0.085); // 12 foot R

    const link = (a: number, b: number) => {
      const length = this.nodes[a].pos.distanceTo(this.nodes[b].pos);
      this.constraints.push({ a, b, length, active: true });
    };

    // Structural skeleton
    link(NODE_PELVIS, NODE_SPINE);
    link(NODE_SPINE, NODE_HEAD);
    link(NODE_SPINE, NODE_SHOULDER_L);
    link(NODE_SPINE, NODE_SHOULDER_R);
    link(NODE_SHOULDER_L, NODE_SHOULDER_R);
    link(NODE_PELVIS, NODE_SHOULDER_L);
    link(NODE_PELVIS, NODE_SHOULDER_R);
    link(NODE_SHOULDER_L, NODE_ELBOW_L);
    link(NODE_ELBOW_L, NODE_HAND_L);
    link(NODE_SHOULDER_R, NODE_ELBOW_R);
    link(NODE_ELBOW_R, NODE_HAND_R);
    link(NODE_PELVIS, NODE_KNEE_L);
    link(NODE_KNEE_L, NODE_FOOT_L);
    link(NODE_PELVIS, NODE_KNEE_R);
    link(NODE_KNEE_R, NODE_FOOT_R);
    // Soft posture stabilizers so torso resists folding flat like paper
    link(NODE_PELVIS, NODE_HEAD);
    link(NODE_KNEE_L, NODE_KNEE_R);
  }

  private createSegment(
    name: BodyZone,
    nodeA: number,
    nodeB: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    maxHp: number
  ): SegmentVisual {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { dummy: this, zone: name };
    this.group.add(mesh);
    this.hitMeshes.push(mesh);
    const baseLength = this.nodes[nodeA].pos.distanceTo(this.nodes[nodeB].pos);
    const seg: SegmentVisual = { name, nodeA, nodeB, mesh, baseLength, hp: maxHp, maxHp, detached: false };
    this.segments.push(seg);
    return seg;
  }

  private buildVisuals(): void {
    // Torso (chest + stomach)
    this.createSegment('chest', NODE_PELVIS, NODE_SPINE, new THREE.BoxGeometry(0.38, 0.52, 0.24), this.limbMatShirt, 100);

    // Head (with distinct mannequin face cross)
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.24), this.headMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headMesh.userData = { dummy: this, zone: 'head' as BodyZone };
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1d22' });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.02), eyeMat);
    eyeL.position.set(-0.05, 0.03, 0.12);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), eyeMat);
    mouth.position.set(0, -0.05, 0.12);
    headMesh.add(eyeL, eyeR, mouth);
    this.group.add(headMesh);
    this.hitMeshes.push(headMesh);
    this.detachedHeadMesh = headMesh;
    this.segments.push({
      name: 'head',
      nodeA: NODE_SPINE,
      nodeB: NODE_HEAD,
      mesh: headMesh,
      baseLength: 0.34,
      hp: 45,
      maxHp: 45,
      detached: false,
    });

    // Arms
    this.createSegment('armL', NODE_SHOULDER_L, NODE_ELBOW_L, new THREE.BoxGeometry(0.125, 0.32, 0.13), this.limbMatShirt, 55);
    this.createSegment('armL', NODE_ELBOW_L, NODE_HAND_L, new THREE.BoxGeometry(0.105, 0.3, 0.11), this.headMat, 55);
    this.createSegment('armR', NODE_SHOULDER_R, NODE_ELBOW_R, new THREE.BoxGeometry(0.125, 0.32, 0.13), this.limbMatShirt, 55);
    this.createSegment('armR', NODE_ELBOW_R, NODE_HAND_R, new THREE.BoxGeometry(0.105, 0.3, 0.11), this.headMat, 55);

    // Legs
    this.createSegment('legL', NODE_PELVIS, NODE_KNEE_L, new THREE.BoxGeometry(0.155, 0.45, 0.16), this.limbMatPants, 65);
    this.createSegment('legL', NODE_KNEE_L, NODE_FOOT_L, new THREE.BoxGeometry(0.14, 0.44, 0.15), this.limbMatPants, 65);
    this.createSegment('legR', NODE_PELVIS, NODE_KNEE_R, new THREE.BoxGeometry(0.155, 0.45, 0.16), this.limbMatPants, 65);
    this.createSegment('legR', NODE_KNEE_R, NODE_FOOT_R, new THREE.BoxGeometry(0.14, 0.44, 0.15), this.limbMatPants, 65);
  }

  public addWoundDecal(worldPoint: THREE.Vector3, worldNormal: THREE.Vector3, targetMesh: THREE.Mesh, size = 0.065): void {
    if (this.woundMeshes.length >= this.maxWounds) {
      const oldest = this.woundMeshes.shift()!;
      oldest.parent?.remove(oldest);
      oldest.geometry.dispose();
    }
    const wound = new THREE.Mesh(
      new THREE.CircleGeometry(size, 7),
      new THREE.MeshStandardMaterial({
        color: '#4e0306',
        roughness: 0.25,
        metalness: 0.05,
        emissive: '#220102',
        emissiveIntensity: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      })
    );
    const localPt = targetMesh.worldToLocal(worldPoint.clone());
    wound.position.copy(localPt);
    const invQ = targetMesh.getWorldQuaternion(new THREE.Quaternion()).invert();
    const localN = worldNormal.clone().applyQuaternion(invQ).normalize();
    wound.position.addScaledVector(localN, 0.008);
    wound.lookAt(wound.position.clone().add(localN));
    targetMesh.add(wound);
    this.woundMeshes.push(wound);
  }

  public applyHit(
    zone: BodyZone,
    hitPoint: THREE.Vector3,
    dir: THREE.Vector3,
    damage: number,
    knockback: number,
    allowDismember: boolean,
    goreLevel: GoreLevel,
    hitMesh: THREE.Mesh
  ): { killed: boolean; dismembered: boolean; detachedMesh?: THREE.Mesh; detachedPos?: THREE.Vector3; stumpNode?: number } {
    const mult = zone === 'head' ? 2.6 : zone === 'chest' ? 1.15 : zone === 'stomach' ? 1.0 : 0.72;
    const totalDmg = damage * mult;
    this.health -= totalDmg;
    this.lastHitZone = zone;
    this.hitFlash = 0.14;
    const wasAlive = this.isAlive;

    if (goreLevel !== 'off') {
      const normal = dir.clone().negate();
      this.addWoundDecal(hitPoint, normal, hitMesh, zone === 'head' ? 0.058 : 0.072);
    }

    // Trigger ragdoll on any hit (authentic physical sandbox!)
    this.isRagdoll = true;
    this.bleedTimer = Math.max(this.bleedTimer, goreLevel === 'extreme' ? 8 : 5);
    if (this.health <= 0 || zone === 'head') {
      this.isAlive = false;
    }

    // Impulse force applied to impacted node(s)
    const impulseScale = knockback * 0.022;
    const imp = dir.clone().normalize().multiplyScalar(impulseScale);
    const nodeIdx = this.zoneToPrimaryNode(zone);
    this.applyImpulse(nodeIdx, imp);
    // Slight sympathetic transfer to torso
    this.applyImpulse(NODE_SPINE, imp.clone().multiplyScalar(0.32));

    let dismembered = false;
    let detachedMesh: THREE.Mesh | undefined;
    let detachedPos: THREE.Vector3 | undefined;
    let stumpNode: number | undefined;

    if (allowDismember && goreLevel !== 'off' && goreLevel !== 'low') {
      const segs = this.segments.filter((s) => s.name === zone && !s.detached);
      const dmgThreshold = zone === 'head' ? 58 : 66;
      const shouldSever =
        zone !== 'chest' &&
        zone !== 'stomach' &&
        (totalDmg >= dmgThreshold || (goreLevel === 'extreme' && Math.random() < 0.55));

      if (shouldSever && segs.length > 0) {
        dismembered = true;
        if (zone === 'head' && this.headAttached) {
          this.headAttached = false;
          const headSeg = segs[0];
          headSeg.detached = true;
          detachedPos = this.nodes[NODE_HEAD].pos.clone();
          detachedMesh = this.createSeveredHead();
          headSeg.mesh.visible = false;
          stumpNode = NODE_SPINE;
          this.addBoneStump(NODE_SPINE, 0.06, 0.08);
          this.constraints.forEach((c) => {
            if (c.a === NODE_HEAD || c.b === NODE_HEAD) c.active = false;
          });
          this.isAlive = false;
        } else if (zone !== 'head') {
          const seg = segs[segs.length - 1]; // outer segment
          seg.detached = true;
          seg.mesh.visible = false;
          detachedPos = this.nodes[seg.nodeB].pos.clone();
          detachedMesh = this.createSeveredLimb(zone);
          stumpNode = seg.nodeA;
          this.addBoneStump(seg.nodeA, 0.055, 0.065);
          this.constraints.forEach((c) => {
            if ((c.a === seg.nodeA && c.b === seg.nodeB) || (c.b === seg.nodeA && c.a === seg.nodeB)) {
              c.active = false;
            }
          });
          if (zone === 'legL' || zone === 'legR') {
            this.isAlive = false;
          }
        }
      }
    }

    return {
      killed: wasAlive && !this.isAlive,
      dismembered,
      detachedMesh,
      detachedPos,
      stumpNode,
    };
  }

  private addBoneStump(nodeIdx: number, radius: number, length: number): void {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.15, length, 8), this.fleshMat);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, length * 1.4, 6), this.boneMat);
    bone.position.y = length * 0.42;
    stump.add(bone);
    stump.userData = { stumpNode: nodeIdx };
    this.group.add(stump);
    const seg = this.segments.find((s) => s.nodeA === nodeIdx && !s.stumpMesh);
    if (seg) seg.stumpMesh = stump;
  }

  private createSeveredHead(): THREE.Mesh {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.24), this.headMat.clone());
    head.castShadow = true;
    g.add(head);
    const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.04, 8), this.fleshMat);
    neckCap.position.y = -0.14;
    g.add(neckCap);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.08, 6), this.boneMat);
    spine.position.y = -0.17;
    g.add(spine);
    const wrapper = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.001, 0.001), this.fleshMat);
    wrapper.add(g);
    return wrapper;
  }

  private createSeveredLimb(zone: BodyZone): THREE.Mesh {
    const isArm = zone === 'armL' || zone === 'armR';
    const mat = isArm ? this.headMat : this.limbMatPants;
    const limb = new THREE.Mesh(new THREE.BoxGeometry(isArm ? 0.11 : 0.14, isArm ? 0.3 : 0.42, isArm ? 0.11 : 0.15), mat);
    limb.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 7), this.fleshMat);
    cap.position.y = isArm ? 0.15 : 0.21;
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 6), this.boneMat);
    bone.position.y = isArm ? 0.19 : 0.25;
    limb.add(cap, bone);
    return limb;
  }

  private zoneToPrimaryNode(zone: BodyZone): number {
    switch (zone) {
      case 'head':
        return NODE_HEAD;
      case 'chest':
        return NODE_SPINE;
      case 'stomach':
        return NODE_PELVIS;
      case 'armL':
        return NODE_ELBOW_L;
      case 'armR':
        return NODE_ELBOW_R;
      case 'legL':
        return NODE_KNEE_L;
      case 'legR':
        return NODE_KNEE_R;
    }
  }

  public applyImpulse(nodeIdx: number, impulse: THREE.Vector3): void {
    const n = this.nodes[nodeIdx];
    if (!n) return;
    n.old.addScaledVector(impulse, -1 / Math.max(0.4, n.mass));
  }

  public step(dt: number, colliders: AABBCollider[], floorY = 0): void {
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.limbMatShirt.emissive.setHex(this.hitFlash > 0 ? 0x440606 : 0x000000);
    }
    if (this.bleedTimer > 0) {
      this.bleedTimer = Math.max(0, this.bleedTimer - dt);
    }

    if (!this.isRagdoll) {
      this.syncMeshes();
      return;
    }

    const gravity = -19.5 * dt * dt;
    const drag = 0.985;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      _tmpA.copy(n.pos).sub(n.old).multiplyScalar(drag);
      n.old.copy(n.pos);
      n.pos.add(_tmpA);
      n.pos.y += gravity;
    }

    // Distance constraints (6 iterations keeps skeleton taut and natural)
    for (let iter = 0; iter < 6; iter++) {
      for (let i = 0; i < this.constraints.length; i++) {
        const c = this.constraints[i];
        if (!c.active) continue;
        const na = this.nodes[c.a];
        const nb = this.nodes[c.b];
        _tmpB.subVectors(nb.pos, na.pos);
        const dist = _tmpB.length();
        if (dist < 0.0001) continue;
        const diff = (dist - c.length) / dist;
        const totalMass = na.mass + nb.mass;
        const wa = nb.mass / totalMass;
        const wb = na.mass / totalMass;
        na.pos.addScaledVector(_tmpB, diff * wa * 0.92);
        nb.pos.addScaledVector(_tmpB, -diff * wb * 0.92);
      }

      // Floor & AABB prop/wall collisions
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.pos.y - n.radius < floorY) {
          n.pos.y = floorY + n.radius;
          // Strong ground friction so ragdolls settle naturally
          const vx = n.pos.x - n.old.x;
          const vz = n.pos.z - n.old.z;
          n.old.x = n.pos.x - vx * 0.62;
          n.old.z = n.pos.z - vz * 0.62;
        }
        for (let k = 0; k < colliders.length; k++) {
          const box = colliders[k];
          if (
            n.pos.x + n.radius > box.minX &&
            n.pos.x - n.radius < box.maxX &&
            n.pos.y + n.radius > box.minY &&
            n.pos.y - n.radius < box.maxY &&
            n.pos.z + n.radius > box.minZ &&
            n.pos.z - n.radius < box.maxZ
          ) {
            const dx1 = n.pos.x + n.radius - box.minX;
            const dx2 = box.maxX - (n.pos.x - n.radius);
            const dy1 = box.maxY - (n.pos.y - n.radius);
            const dz1 = n.pos.z + n.radius - box.minZ;
            const dz2 = box.maxZ - (n.pos.z - n.radius);
            const minPen = Math.min(dx1, dx2, dy1, dz1, dz2);
            if (minPen === dy1) {
              n.pos.y = box.maxY + n.radius;
              n.old.x = THREE.MathUtils.lerp(n.old.x, n.pos.x, 0.3);
              n.old.z = THREE.MathUtils.lerp(n.old.z, n.pos.z, 0.3);
            } else if (minPen === dx1) n.pos.x = box.minX - n.radius;
            else if (minPen === dx2) n.pos.x = box.maxX + n.radius;
            else if (minPen === dz1) n.pos.z = box.minZ - n.radius;
            else n.pos.z = box.maxZ + n.radius;
          }
        }
      }
    }

    this.syncMeshes();
  }

  private syncMeshes(): void {
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.stumpMesh) {
        seg.stumpMesh.position.copy(this.nodes[seg.nodeA].pos);
      }
      if (seg.detached) continue;
      const a = this.nodes[seg.nodeA].pos;
      const b = this.nodes[seg.nodeB].pos;
      if (seg.name === 'head') {
        seg.mesh.position.copy(b);
        _tmpDir.subVectors(b, a).normalize();
        _quat.setFromUnitVectors(_upVec, _tmpDir);
        seg.mesh.quaternion.copy(_quat);
        if (!this.isRagdoll) {
          seg.mesh.rotation.y = this.yaw;
        }
      } else {
        seg.mesh.position.copy(a).add(b).multiplyScalar(0.5);
        _tmpDir.subVectors(b, a);
        if (_tmpDir.lengthSq() > 0.00001) {
          _tmpDir.normalize();
          _quat.setFromUnitVectors(_upVec, _tmpDir);
          seg.mesh.quaternion.copy(_quat);
        }
        if (!this.isRagdoll && seg.name === 'chest') {
          seg.mesh.rotation.y = this.yaw;
        }
      }
    }
    void this.detachedHeadMesh;
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.woundMeshes.forEach((w) => {
      w.geometry.dispose();
      (w.material as THREE.Material).dispose();
    });
    this.segments.forEach((s) => {
      s.mesh.geometry.dispose();
      if (s.stumpMesh) s.stumpMesh.geometry.dispose();
    });
    this.limbMatShirt.dispose();
    this.limbMatPants.dispose();
    this.headMat.dispose();
    this.boneMat.dispose();
    this.fleshMat.dispose();
  }
}

export class GoreSystem {
  private scene: THREE.Scene;
  private splatTextures: THREE.CanvasTexture[];
  private poolTexture: THREE.CanvasTexture;
  private bloodDrops: BloodDrop[] = [];
  private bloodDropMesh: THREE.InstancedMesh;
  private maxDrops = 520;
  private decals: THREE.Mesh[] = [];
  private maxDecals = 240;
  private pools: BloodPool[] = [];
  private maxPools = 24;
  private gibs: GibChunk[] = [];
  private decalGeo = new THREE.PlaneGeometry(1, 1);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.splatTextures = [
      createBloodSplatTexture(0),
      createBloodSplatTexture(1),
      createBloodSplatTexture(2),
      createBloodSplatTexture(3),
    ];
    this.poolTexture = createBloodPoolTexture();

    const dropGeo = new THREE.BoxGeometry(0.036, 0.036, 0.036);
    const dropMat = new THREE.MeshStandardMaterial({
      color: '#7c070a',
      roughness: 0.22,
      metalness: 0.1,
    });
    this.bloodDropMesh = new THREE.InstancedMesh(dropGeo, dropMat, this.maxDrops);
    this.bloodDropMesh.frustumCulled = false;
    this.bloodDropMesh.count = 0;
    this.scene.add(this.bloodDropMesh);
  }

  public spawnImpactBlood(
    point: THREE.Vector3,
    bulletDir: THREE.Vector3,
    goreLevel: GoreLevel,
    isHeadshot: boolean,
    dummy: RagdollDummy,
    spawnPool: boolean
  ): void {
    if (goreLevel === 'off') return;
    const count =
      goreLevel === 'low'
        ? isHeadshot ? 10 : 6
        : goreLevel === 'realistic'
          ? isHeadshot ? 30 : 18
          : isHeadshot ? 58 : 34;

    const dir = bulletDir.clone().normalize();
    for (let i = 0; i < count; i++) {
      const isMist = i % 3 === 0;
      const spread = isMist ? 0.8 : 0.52;
      const speed = (isMist ? 2.0 : 4.2) + Math.random() * (isHeadshot ? 5.8 : 3.6);
      const vel = dir.clone().multiplyScalar(speed);
      vel.x += (Math.random() - 0.5) * spread * speed;
      vel.y += (Math.random() * 0.65 - 0.12) * speed * 0.65;
      vel.z += (Math.random() - 0.5) * spread * speed;

      // Occasional entry back-spray
      if (i % 5 === 0) vel.multiplyScalar(-0.35);

      if (this.bloodDrops.length >= this.maxDrops) {
        this.bloodDrops.shift();
      }
      this.bloodDrops.push({
        pos: point.clone(),
        vel,
        scale: isMist ? 1.6 + Math.random() * 1.4 : 0.6 + Math.random() * 0.9,
        life: 0.5 + Math.random() * 0.9,
        isMist,
      });
    }

    if (spawnPool && this.pools.length < this.maxPools && goreLevel !== 'low') {
      const hasPool = this.pools.some((p) => p.dummy.id === dummy.id);
      if (!hasPool) {
        const mat = new THREE.MeshStandardMaterial({
          map: this.poolTexture,
          transparent: true,
          opacity: 0.94,
          roughness: 0.18,
          metalness: 0.14,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const m = new THREE.Mesh(this.decalGeo, mat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.random() * Math.PI * 2;
        m.position.set(point.x, 0.014, point.z);
        m.scale.set(0.1, 0.1, 1);
        this.scene.add(m);
        this.pools.push({
          mesh: m,
          targetScale: (goreLevel === 'extreme' ? 2.1 : 1.35) + Math.random() * 0.5,
          scale: 0.12,
          growSpeed: 0.28 + Math.random() * 0.16,
          sourceNodeIdx: NODE_SPINE,
          dummy,
        });
      }
    }
  }

  public addGib(mesh: THREE.Mesh, pos: THREE.Vector3, impulseDir: THREE.Vector3, speed: number): void {
    mesh.position.copy(pos);
    this.scene.add(mesh);
    const vel = impulseDir.clone().normalize().multiplyScalar(speed);
    vel.y += 2.6 + Math.random() * 2.2;
    vel.x += (Math.random() - 0.5) * 2.5;
    vel.z += (Math.random() - 0.5) * 2.5;
    this.gibs.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7),
      life: 16,
      bleedTimer: 2.2,
    });
  }

  public spawnFloorDecal(x: number, y: number, z: number, size: number): void {
    if (this.decals.length >= this.maxDecals) {
      const oldest = this.decals.shift()!;
      this.scene.remove(oldest);
      (oldest.material as THREE.Material).dispose();
    }
    const tex = this.splatTextures[Math.floor(Math.random() * this.splatTextures.length)];
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity: 0.92,
      roughness: 0.22,
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const m = new THREE.Mesh(this.decalGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.random() * Math.PI * 2;
    m.position.set(x, y + 0.012 + Math.random() * 0.008, z);
    m.scale.set(size, size, 1);
    this.scene.add(m);
    this.decals.push(m);
  }

  public spawnWallDecal(point: THREE.Vector3, normal: THREE.Vector3, size: number): void {
    if (this.decals.length >= this.maxDecals) {
      const oldest = this.decals.shift()!;
      this.scene.remove(oldest);
      (oldest.material as THREE.Material).dispose();
    }
    const tex = this.splatTextures[Math.floor(Math.random() * this.splatTextures.length)];
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity: 0.88,
      roughness: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(this.decalGeo, mat);
    m.position.copy(point).addScaledVector(normal, 0.016);
    m.lookAt(m.position.clone().add(normal));
    m.scale.set(size, size, 1);
    this.scene.add(m);
    this.decals.push(m);
  }

  public update(dt: number, decalsEnabled: boolean, dummies: RagdollDummy[], goreLevel: GoreLevel): void {
    // Bleeding drips from recently shot dummies
    if (goreLevel !== 'off') {
      for (let i = 0; i < dummies.length; i++) {
        const d = dummies[i];
        if (d.bleedTimer > 0 && Math.random() < (goreLevel === 'extreme' ? 0.36 : 0.16)) {
          const p = d.nodes[NODE_SPINE].pos;
          if (this.bloodDrops.length < this.maxDrops) {
            this.bloodDrops.push({
              pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.2, p.y, p.z + (Math.random() - 0.5) * 0.2),
              vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, Math.random() * 0.8, (Math.random() - 0.5) * 1.4),
              scale: 0.75 + Math.random() * 0.5,
              life: 0.8,
              isMist: false,
            });
          }
        }
      }
    }

    // Update blood drops
    let visible = 0;
    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const b = this.bloodDrops[i];
      b.life -= dt;
      b.vel.y -= 17.5 * dt;
      b.vel.multiplyScalar(1 - Math.min(0.4, dt * (b.isMist ? 2.4 : 0.3)));
      b.pos.addScaledVector(b.vel, dt);

      if (b.pos.y <= 0.01) {
        if (decalsEnabled && !b.isMist && Math.random() < 0.42) {
          this.spawnFloorDecal(b.pos.x, 0, b.pos.z, 0.28 + Math.random() * 0.46);
        }
        this.bloodDrops.splice(i, 1);
        continue;
      }
      if (b.life <= 0) {
        this.bloodDrops.splice(i, 1);
        continue;
      }
      _mat4.makeScale(b.scale, b.scale, b.scale);
      _mat4.setPosition(b.pos);
      this.bloodDropMesh.setMatrixAt(visible++, _mat4);
    }
    this.bloodDropMesh.count = visible;
    this.bloodDropMesh.instanceMatrix.needsUpdate = true;

    // Expand pools smoothly beneath fallen bleeding dummies
    for (let i = 0; i < this.pools.length; i++) {
      const pool = this.pools[i];
      const n = pool.dummy.nodes[pool.sourceNodeIdx];
      if (pool.scale < pool.targetScale) {
        pool.scale = Math.min(pool.targetScale, pool.scale + pool.growSpeed * dt);
        pool.mesh.scale.set(pool.scale, pool.scale, 1);
      }
      if (n.pos.y < 0.45) {
        pool.mesh.position.x = THREE.MathUtils.lerp(pool.mesh.position.x, n.pos.x, dt * 1.4);
        pool.mesh.position.z = THREE.MathUtils.lerp(pool.mesh.position.z, n.pos.z, dt * 1.4);
      }
    }

    // Update severed gib chunks
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      g.life -= dt;
      g.vel.y -= 18 * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      g.mesh.rotation.x += g.angVel.x * dt;
      g.mesh.rotation.y += g.angVel.y * dt;
      g.mesh.rotation.z += g.angVel.z * dt;
      if (g.mesh.position.y < 0.08) {
        g.mesh.position.y = 0.08;
        if (Math.abs(g.vel.y) > 1.2 && decalsEnabled) {
          this.spawnFloorDecal(g.mesh.position.x, 0, g.mesh.position.z, 0.45);
        }
        g.vel.y *= -0.28;
        g.vel.x *= 0.65;
        g.vel.z *= 0.65;
        g.angVel.multiplyScalar(0.68);
      }
      if (g.bleedTimer > 0 && Math.random() < 0.25) {
        g.bleedTimer -= dt;
        if (this.bloodDrops.length < this.maxDrops) {
          this.bloodDrops.push({
            pos: g.mesh.position.clone(),
            vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 1.2, (Math.random() - 0.5) * 1.5),
            scale: 0.9,
            life: 0.5,
            isMist: false,
          });
        }
      }
      if (g.life <= 0) {
        this.scene.remove(g.mesh);
        this.gibs.splice(i, 1);
      }
    }
  }

  public clearAll(): void {
    this.decals.forEach((m) => {
      this.scene.remove(m);
      (m.material as THREE.Material).dispose();
    });
    this.decals = [];
    this.pools.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.pools = [];
    this.gibs.forEach((g) => this.scene.remove(g.mesh));
    this.gibs = [];
    this.bloodDrops = [];
    this.bloodDropMesh.count = 0;
    this.bloodDropMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.clearAll();
    this.scene.remove(this.bloodDropMesh);
    this.bloodDropMesh.geometry.dispose();
    (this.bloodDropMesh.material as THREE.Material).dispose();
    this.decalGeo.dispose();
    this.splatTextures.forEach((t) => t.dispose());
    this.poolTexture.dispose();
  }
}
