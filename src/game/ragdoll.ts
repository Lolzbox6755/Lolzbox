import * as THREE from 'three';
import { createBloodPoolTexture, createBloodSplatTexture } from './textures';
import type { DummyBehaviorMode, DummyRole, GoreLevel } from './types';

export interface AABBCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export type BodyZone = 'head' | 'chest' | 'stomach' | 'armL' | 'armR' | 'legL' | 'legR';
export type DummyPersonality = 'calm' | 'coward' | 'fighter';
export type DummyAIState = 'idle' | 'walk' | 'flee' | 'fight' | 'alert' | 'stunned' | 'surrendered';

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
  isNeck?: boolean;
}

interface JointCap {
  nodeIdx: number;
  mesh: THREE.Mesh;
}

interface GibChunk {
  mesh: THREE.Object3D;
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

// Connected anatomical 14-node rig (with dedicated neck node!)
export const NODE_PELVIS = 0;
export const NODE_SPINE = 1;
export const NODE_NECK = 2;
export const NODE_HEAD = 3;
export const NODE_SHOULDER_L = 4;
export const NODE_SHOULDER_R = 5;
export const NODE_ELBOW_L = 6;
export const NODE_ELBOW_R = 7;
export const NODE_HAND_L = 8;
export const NODE_HAND_R = 9;
export const NODE_KNEE_L = 10;
export const NODE_KNEE_R = 11;
export const NODE_FOOT_L = 12;
export const NODE_FOOT_R = 13;

const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();

const DUMMY_OUTFITS = [
  { shirt: '#6c757d', pants: '#2f3540', head: '#d8b498', hair: '#2b1e16' },
  { shirt: '#a8442a', pants: '#262b33', head: '#d4a373', hair: '#3d2a1d' },
  { shirt: '#3a5a40', pants: '#23262d', head: '#c69978', hair: '#18181b' },
  { shirt: '#2b4f78', pants: '#1f232a', head: '#e0bc9d', hair: '#6a4b2a' },
  { shirt: '#a9916d', pants: '#343840', head: '#b88662', hair: '#141416' },
  { shirt: '#5b3a66', pants: '#272933', head: '#e5c5a8', hair: '#4a3121' },
];

const CRIMINAL_OUTFITS = [
  { shirt: '#1e2024', pants: '#16181c', head: '#202226', hair: '#14161a' }, // black ski-mask gunman
  { shirt: '#4f1d1d', pants: '#1c1e24', head: '#1e2024', hair: '#14161a' }, // burgundy robber
  { shirt: '#2a2e34', pants: '#1d2128', head: '#23252a', hair: '#16181d' }, // dark charcoal hoodie
  { shirt: '#3c3024', pants: '#1f1d1a', head: '#1c1e22', hair: '#111214' }, // brown heavy thug
];

const HOSTAGE_OUTFITS = [
  { shirt: '#c9d1d9', pants: '#30363d', head: '#e2be9e', hair: '#3d2a1d' },
  { shirt: '#3b82f6', pants: '#2c3440', head: '#d6a984', hair: '#1a1a1d' },
  { shirt: '#d97706', pants: '#3a3f4a', head: '#c69978', hair: '#2a1d15' },
];

const LINES_CALM = [
  'Nice day out.',
  'Anyone see my keys?',
  'Pretty quiet here.',
  'Hey, nice gear.',
  'Just passing through.',
  'Feels like rain later.',
];
const LINES_PANIC = [
  'Run! He has a gun!',
  'Oh god, no!',
  'Please dont shoot!',
  'Somebody help!',
  'Get out of here!',
  'What are you doing?!',
  'Stay back from me!',
];
const LINES_HOSTILE_WARN = [
  'Put that gun down!',
  'Hey! Back off!',
  'Point that somewhere else!',
  'Last warning, buddy!',
  'You want trouble?!',
];
const LINES_HOSTILE_ATTACK = [
  'Take him down!',
  'You asked for this!',
  'Get him!',
  'Opening fire!',
  'Youre dead!',
];
const LINES_SAW_BODY = [
  'Oh no! Hes down!',
  'Call for help!',
  'What did you do?!',
  'He killed him!',
  'Im getting outta here!',
];
const LINES_PAIN = [
  'AAAH! Im hit!',
  'My chest! Ugh!',
  'NO! It burns!',
  'Argh! Stop!',
  'Gah! Medic!',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export interface AIContext {
  playerPos: THREE.Vector3;
  playerYaw: number;
  playerAimingAtDummyId: number | null;
  colliders: AABBCollider[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  allDummies: RagdollDummy[];
  behaviorMode: DummyBehaviorMode;
  onDummySpeak: (dummy: RagdollDummy, text: string, mood: 'calm' | 'panic' | 'hostile' | 'pain') => void;
  onDummyAttackPlayer: (dummy: RagdollDummy, damage: number, isRanged: boolean, muzzlePos: THREE.Vector3) => void;
}

export class RagdollDummy {
  public readonly id: number;
  public readonly group = new THREE.Group();
  public readonly nodes: VerletNode[] = [];
  public readonly constraints: DistanceConstraint[] = [];
  public readonly segments: SegmentVisual[] = [];
  public readonly joints: JointCap[] = [];
  public readonly hitMeshes: THREE.Mesh[] = [];
  public isAlive = true;
  public isRagdoll = false;
  public health = 100;
  public maxHealth = 100;
  public bleedTimer = 0;
  public spurtTimer = 0;
  public spurtNodeIdx = NODE_SPINE;
  public twitchTimer = 0;
  public lastHitZone: BodyZone = 'chest';
  public hitFlash = 0;
  public headAttached = true;

  // Personality & AI state
  public personality: DummyPersonality;
  public aiState: DummyAIState = 'idle';
  public hasSidearm = false;
  public speechText = '';
  public speechMood: 'calm' | 'panic' | 'hostile' | 'pain' = 'calm';
  public speechTimer = 0;
  public speechCooldown = 1.5 + Math.random() * 4;
  public voicePitchOffset: number;
  public worldPos = new THREE.Vector3();
  public facingYaw: number;

  private walkPhase = Math.random() * Math.PI * 2;
  private wanderTarget = new THREE.Vector3();
  private stateTimer = 1 + Math.random() * 3;
  private attackCooldown = 0.8 + Math.random() * 0.6;
  private threatMemory = 0;
  private sawCorpseIds = new Set<number>();

  private spawnPos: THREE.Vector3;
  private baseShirtColor: THREE.Color;
  private baseSkinColor: THREE.Color;
  private limbMatShirt: THREE.MeshStandardMaterial;
  private limbMatPants: THREE.MeshStandardMaterial;
  private headMat: THREE.MeshStandardMaterial;
  private hairMat: THREE.MeshStandardMaterial;
  private beltMat: THREE.MeshStandardMaterial;
  private bootMat: THREE.MeshStandardMaterial;
  private boneMat: THREE.MeshStandardMaterial;
  private fleshMat: THREE.MeshStandardMaterial;
  private woundMeshes: THREE.Mesh[] = [];
  private maxWounds = 18;
  private headMeshRef: THREE.Mesh | null = null;
  private sidearmGroup: THREE.Group | null = null;
  private outfitIdx: number;

  public role: DummyRole = 'default';
  public isSurrendered = false;
  public stunTimer = 0;

  constructor(
    id: number,
    pos: THREE.Vector3,
    yaw = 0,
    outfitIdx = 0,
    personality?: DummyPersonality,
    scale = 1,
    role: DummyRole = 'default'
  ) {
    this.id = id;
    this.role = role;
    this.spawnPos = pos.clone();
    this.worldPos.copy(pos);
    this.facingYaw = yaw;
    this.outfitIdx = outfitIdx;
    this.voicePitchOffset = ((id * 37) % 10) * 0.03 - 0.14;

    if (personality) {
      this.personality = personality;
    } else if (role === 'criminal') {
      this.personality = 'fighter';
    } else if (role === 'hostage') {
      this.personality = 'coward';
      this.isSurrendered = true;
      this.aiState = 'surrendered';
    } else {
      const roll = Math.random();
      this.personality = roll < 0.34 ? 'fighter' : roll < 0.68 ? 'coward' : 'calm';
    }
    // Disabled ranged firearms completely — dummies can NEVER damage player from far away!
    this.hasSidearm = false;
    this.wanderTarget.copy(pos);
    if (scale !== 1) {
      this.group.scale.setScalar(scale);
    }

    const outfitPool =
      role === 'criminal' ? CRIMINAL_OUTFITS : role === 'hostage' ? HOSTAGE_OUTFITS : DUMMY_OUTFITS;
    const outfit = outfitPool[outfitIdx % outfitPool.length];
    this.baseShirtColor = new THREE.Color(outfit.shirt);
    this.baseSkinColor = new THREE.Color(outfit.head);

    this.limbMatShirt = new THREE.MeshStandardMaterial({
      color: outfit.shirt,
      roughness: 0.78,
      metalness: 0.05,
    });
    this.limbMatPants = new THREE.MeshStandardMaterial({
      color: outfit.pants,
      roughness: 0.82,
      metalness: 0.05,
    });
    this.headMat = new THREE.MeshStandardMaterial({
      color: outfit.head,
      roughness: 0.62,
      metalness: 0.02,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: outfit.hair,
      roughness: 0.88,
      metalness: 0.04,
    });
    this.beltMat = new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      roughness: 0.48,
      metalness: 0.35,
    });
    this.bootMat = new THREE.MeshStandardMaterial({
      color: '#14161a',
      roughness: 0.54,
      metalness: 0.18,
    });
    this.boneMat = new THREE.MeshStandardMaterial({
      color: '#ede6d8',
      roughness: 0.58,
      metalness: 0.04,
    });
    this.fleshMat = new THREE.MeshStandardMaterial({
      color: '#7a060b',
      roughness: 0.24,
      metalness: 0.12,
      emissive: '#350205',
      emissiveIntensity: 0.55,
    });

    this.initSkeleton();
    this.buildVisuals();
    this.syncMeshes();
  }

  private toWorld(lx: number, ly: number, lz: number): THREE.Vector3 {
    const c = Math.cos(this.facingYaw);
    const s = Math.sin(this.facingYaw);
    return new THREE.Vector3(
      this.worldPos.x + lx * c + lz * s,
      this.worldPos.y + ly,
      this.worldPos.z - lx * s + lz * c
    );
  }

  private initSkeleton(): void {
    const addNode = (x: number, y: number, z: number, mass: number, radius: number) => {
      const p = this.toWorld(x, y, z);
      this.nodes.push({ pos: p.clone(), old: p.clone(), mass, radius });
    };

    // Tight, anatomically connected skeleton — head sits squarely on neck!
    addNode(0, 0.94, 0, 2.4, 0.13);       // 0 pelvis
    addNode(0, 1.32, 0, 2.6, 0.15);       // 1 spine/upper chest
    addNode(0, 1.48, 0, 1.2, 0.075);      // 2 neck base (connects chest -> head)
    addNode(0, 1.63, 0, 1.15, 0.125);     // 3 head center
    addNode(-0.24, 1.35, 0, 0.95, 0.08);  // 4 shoulder L
    addNode(0.24, 1.35, 0, 0.95, 0.08);   // 5 shoulder R
    addNode(-0.31, 1.07, 0.04, 0.72, 0.07);// 6 elbow L
    addNode(0.31, 1.07, 0.04, 0.72, 0.07); // 7 elbow R
    addNode(-0.32, 0.81, 0.08, 0.52, 0.06);// 8 hand L
    addNode(0.32, 0.81, 0.08, 0.52, 0.06); // 9 hand R
    addNode(-0.12, 0.51, 0.02, 1.1, 0.085);// 10 knee L
    addNode(0.12, 0.51, 0.02, 1.1, 0.085); // 11 knee R
    addNode(-0.12, 0.08, 0.04, 0.9, 0.08); // 12 foot L
    addNode(0.12, 0.08, 0.04, 0.9, 0.08);  // 13 foot R

    const link = (a: number, b: number) => {
      const length = this.nodes[a].pos.distanceTo(this.nodes[b].pos);
      this.constraints.push({ a, b, length, active: true });
    };

    // Structural spine + connected neck + head
    link(NODE_PELVIS, NODE_SPINE);
    link(NODE_SPINE, NODE_NECK);
    link(NODE_NECK, NODE_HEAD);
    link(NODE_SPINE, NODE_HEAD); // posture stabilizer keeps head anchored firmly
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
    link(NODE_KNEE_L, NODE_KNEE_R);
    link(NODE_PELVIS, NODE_NECK);
  }

  private createSegment(
    name: BodyZone,
    nodeA: number,
    nodeB: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    maxHp: number,
    isNeck = false
  ): SegmentVisual {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { dummy: this, zone: name };
    this.group.add(mesh);
    this.hitMeshes.push(mesh);
    const baseLength = this.nodes[nodeA].pos.distanceTo(this.nodes[nodeB].pos);
    const seg: SegmentVisual = { name, nodeA, nodeB, mesh, baseLength, hp: maxHp, maxHp, detached: false, isNeck };
    this.segments.push(seg);
    return seg;
  }

  private addJoint(nodeIdx: number, radius: number, mat: THREE.Material, zone: BodyZone): void {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { dummy: this, zone };
    this.group.add(m);
    this.hitMeshes.push(m);
    this.joints.push({ nodeIdx, mesh: m });
  }

  private buildVisuals(): void {
    // Contoured torso (chest + shoulders + waist belt)
    const torsoMesh = this.createSegment(
      'chest',
      NODE_PELVIS,
      NODE_SPINE,
      new THREE.CylinderGeometry(0.185, 0.145, 0.48, 8),
      this.limbMatShirt,
      100
    ).mesh;
    torsoMesh.scale.set(1.18, 1, 0.72);
    // Belt buckle accent on waist
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.25), this.beltMat);
    belt.position.set(0, -0.2, 0);
    torsoMesh.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.04), new THREE.MeshStandardMaterial({ color: '#b5bcc4', metalness: 0.85, roughness: 0.25 }));
    buckle.position.set(0, -0.2, 0.13);
    torsoMesh.add(buckle);

    // Distinct tactical vest & red armband marker for SWAT Criminal suspects
    if (this.role === 'criminal') {
      const crimVest = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.31, 0.29),
        new THREE.MeshStandardMaterial({ color: '#14161b', roughness: 0.6, metalness: 0.25 })
      );
      crimVest.position.set(0, 0.03, 0);
      torsoMesh.add(crimVest);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.39, 0.045, 0.31),
        new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.55, metalness: 0.08 })
      );
      band.position.set(0, 0.14, 0);
      torsoMesh.add(band);
    }

    // SOLID CONNECTED NECK bridging chest top directly into skull base!
    this.createSegment(
      'chest',
      NODE_SPINE,
      NODE_NECK,
      new THREE.CylinderGeometry(0.068, 0.095, 0.26, 8),
      this.headMat,
      90,
      true
    );
    // Upper neck socket cylinder going firmly inside the skull base
    this.createSegment(
      'head',
      NODE_NECK,
      NODE_HEAD,
      new THREE.CylinderGeometry(0.065, 0.068, 0.21, 8),
      this.headMat,
      45,
      true
    );

    // Rounded sculpted anatomical head with ears, brow, nose, eyes, mouth, and hair
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.22), this.headMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headMesh.userData = { dummy: this, zone: 'head' as BodyZone };

    // Rounded cranium cap + hair variant
    const hairStyle = this.outfitIdx % 3;
    if (hairStyle !== 2) {
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.08, 0.235), this.hairMat);
      hairTop.position.set(0, 0.115, -0.005);
      headMesh.add(hairTop);
    }
    if (hairStyle === 1) {
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), this.hairMat);
      backHair.position.set(0, 0.04, -0.095);
      headMesh.add(backHair);
    } else if (this.personality === 'fighter') {
      // Tactical cap brim for fighters
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.12), this.beltMat);
      brim.position.set(0, 0.095, 0.13);
      headMesh.add(brim);
    }

    // Ears & nose bridge
    const earGeo = new THREE.BoxGeometry(0.032, 0.06, 0.038);
    const earL = new THREE.Mesh(earGeo, this.headMat);
    earL.position.set(-0.112, 0.0, -0.01);
    const earR = earL.clone();
    earR.position.x = 0.112;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.045), this.headMat);
    nose.position.set(0, -0.008, 0.118);

    // Eyes, brows, and mouth
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#14161a' });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.018), eyeMat);
    eyeL.position.set(-0.048, 0.032, 0.112);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.048;
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.02), this.hairMat);
    browL.position.set(-0.048, 0.055, 0.114);
    browL.rotation.z = this.personality === 'fighter' ? -0.25 : 0.05;
    const browR = browL.clone();
    browR.position.x = 0.048;
    browR.rotation.z = this.personality === 'fighter' ? 0.25 : -0.05;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.018), eyeMat);
    mouth.position.set(0, -0.065, 0.112);
    headMesh.add(earL, earR, nose, eyeL, eyeR, browL, browR, mouth);

    this.group.add(headMesh);
    this.hitMeshes.push(headMesh);
    this.headMeshRef = headMesh;
    this.segments.push({
      name: 'head',
      nodeA: NODE_NECK,
      nodeB: NODE_HEAD,
      mesh: headMesh,
      baseLength: 0.18,
      hp: 45,
      maxHp: 45,
      detached: false,
    });

    // Shoulder, elbow, knee & hip sphere joints so zero floating gaps appear when bending
    this.addJoint(NODE_SHOULDER_L, 0.078, this.limbMatShirt, 'armL');
    this.addJoint(NODE_SHOULDER_R, 0.078, this.limbMatShirt, 'armR');
    this.addJoint(NODE_ELBOW_L, 0.058, this.limbMatShirt, 'armL');
    this.addJoint(NODE_ELBOW_R, 0.058, this.limbMatShirt, 'armR');
    this.addJoint(NODE_KNEE_L, 0.075, this.limbMatPants, 'legL');
    this.addJoint(NODE_KNEE_R, 0.075, this.limbMatPants, 'legR');
    this.addJoint(NODE_HAND_L, 0.052, this.headMat, 'armL');
    this.addJoint(NODE_HAND_R, 0.052, this.headMat, 'armR');

    // Tapered cylindrical limbs (much sleeker & more realistic than blocky boxes!)
    this.createSegment('armL', NODE_SHOULDER_L, NODE_ELBOW_L, new THREE.CylinderGeometry(0.062, 0.054, 0.31, 8), this.limbMatShirt, 55);
    this.createSegment('armL', NODE_ELBOW_L, NODE_HAND_L, new THREE.CylinderGeometry(0.052, 0.044, 0.29, 8), this.headMat, 55);
    this.createSegment('armR', NODE_SHOULDER_R, NODE_ELBOW_R, new THREE.CylinderGeometry(0.062, 0.054, 0.31, 8), this.limbMatShirt, 55);
    this.createSegment('armR', NODE_ELBOW_R, NODE_HAND_R, new THREE.CylinderGeometry(0.052, 0.044, 0.29, 8), this.headMat, 55);

    this.createSegment('legL', NODE_PELVIS, NODE_KNEE_L, new THREE.CylinderGeometry(0.082, 0.068, 0.45, 8), this.limbMatPants, 65);
    const shinL = this.createSegment('legL', NODE_KNEE_L, NODE_FOOT_L, new THREE.CylinderGeometry(0.068, 0.058, 0.44, 8), this.limbMatPants, 65).mesh;
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.21), this.bootMat);
    bootL.position.set(0, -0.22, 0.045);
    shinL.add(bootL);

    this.createSegment('legR', NODE_PELVIS, NODE_KNEE_R, new THREE.CylinderGeometry(0.082, 0.068, 0.45, 8), this.limbMatPants, 65);
    const shinR = this.createSegment('legR', NODE_KNEE_R, NODE_FOOT_R, new THREE.CylinderGeometry(0.068, 0.058, 0.44, 8), this.limbMatPants, 65).mesh;
    const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.21), this.bootMat);
    bootR.position.set(0, -0.22, 0.045);
    shinR.add(bootR);

    // Armed fighter pistol attached in right hand (visible when alive)
    if (this.hasSidearm) {
      const gun = new THREE.Group();
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.048, 0.19), this.beltMat);
      slide.position.set(0, 0.02, 0.08);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.048), this.bootMat);
      grip.position.set(0, -0.04, 0.01);
      gun.add(slide, grip);
      gun.position.set(0, -0.14, 0.02);
      gun.rotation.x = Math.PI / 2;
      this.sidearmGroup = gun;
      this.group.add(gun);
    }
  }

  public say(
    text: string,
    mood: 'calm' | 'panic' | 'hostile' | 'pain',
    duration: number,
    onSpeak?: (dummy: RagdollDummy, text: string, mood: 'calm' | 'panic' | 'hostile' | 'pain') => void
  ): void {
    if (!this.isAlive && mood !== 'pain') return;
    if (this.speechTimer > 0.3 && mood === 'calm') return;
    this.speechText = text;
    this.speechMood = mood;
    this.speechTimer = duration;
    this.speechCooldown = mood === 'calm' ? 5.5 + Math.random() * 5 : 2.8 + Math.random() * 2;
    onSpeak?.(this, text, mood);
  }

  public onHearGunshot(
    origin: THREE.Vector3,
    loud: boolean,
    onSpeak: (d: RagdollDummy, t: string, m: 'calm' | 'panic' | 'hostile' | 'pain') => void
  ): void {
    if (!this.isAlive || this.isRagdoll) return;
    const dist = this.worldPos.distanceTo(origin);
    const hearRange = loud ? 34 : 14;
    if (dist > hearRange) return;

    this.threatMemory = Math.max(this.threatMemory, 8);
    if (this.personality === 'coward') {
      this.aiState = 'flee';
      if (this.speechCooldown <= 0.6) {
        this.say(pick(LINES_PANIC), 'panic', 2.8, onSpeak);
      }
    } else if (this.personality === 'fighter') {
      this.aiState = 'fight';
      if (this.speechCooldown <= 0.6) {
        this.say(pick(LINES_HOSTILE_ATTACK), 'hostile', 2.5, onSpeak);
      }
    } else {
      // Calm turns into startled flee when gunfire is close!
      this.aiState = dist < 16 ? 'flee' : 'alert';
      this.facingYaw = Math.atan2(origin.x - this.worldPos.x, origin.z - this.worldPos.z);
      if (this.speechCooldown <= 0.6) {
        this.say(dist < 16 ? pick(LINES_PANIC) : 'Did you hear that?!', dist < 16 ? 'panic' : 'calm', 2.6, onSpeak);
      }
    }
  }

  public flashStun(duration: number, onSpeak?: (d: RagdollDummy, text: string, mood: 'calm' | 'panic' | 'hostile' | 'pain') => void): void {
    if (!this.isAlive || this.isRagdoll || this.isSurrendered) return;
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.aiState = 'stunned';
    this.say('I cant see! My eyes!', 'panic', 3.0, onSpeak);
  }

  public shoutCompliance(onSpeak?: (d: RagdollDummy, text: string, mood: 'calm' | 'panic' | 'hostile' | 'pain') => void): boolean {
    if (!this.isAlive || this.isRagdoll) return false;
    if (this.isSurrendered) return false;
    // Hostages always comply; stunned criminals always comply; un-stunned criminals comply 58% of the time!
    const complyChance = this.role === 'hostage' ? 1.0 : this.stunTimer > 0 ? 0.96 : this.role === 'criminal' ? 0.56 : 0.72;
    if (Math.random() < complyChance) {
      this.isSurrendered = true;
      this.aiState = 'surrendered';
      this.stunTimer = 0;
      this.say(this.role === 'criminal' ? 'Okay! Dont shoot, hands up!' : 'Thank god, SWAT!', 'panic', 3.2, onSpeak);
      return true;
    }
    this.aiState = 'fight';
    this.say('Screw the cops!', 'hostile', 2.4, onSpeak);
    return false;
  }

  public updateAI(dt: number, ctx: AIContext): void {
    if (this.speechTimer > 0) this.speechTimer = Math.max(0, this.speechTimer - dt);
    if (this.speechCooldown > 0) this.speechCooldown = Math.max(0, this.speechCooldown - dt);
    if (this.threatMemory > 0) this.threatMemory = Math.max(0, this.threatMemory - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    if (!this.isAlive || this.isRagdoll) {
      if (this.sidearmGroup) this.sidearmGroup.visible = false;
      return;
    }

    if (this.isSurrendered) {
      this.walkPhase += dt * 1.4;
      this.applyStandingPose(0, false);
      return;
    }

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.walkPhase += dt * 3.0;
      this.applyStandingPose(0, false);
      if (this.stunTimer <= 0) this.aiState = 'alert';
      return;
    }

    if (ctx.behaviorMode === 'static') {
      this.applyStandingPose(0, false);
      return;
    }

    // Effective behavior override from Sandbox/Settings
    const effectivePersona: DummyPersonality =
      ctx.behaviorMode === 'mixed'
        ? this.personality
        : ctx.behaviorMode === 'panic'
          ? 'coward'
          : ctx.behaviorMode === 'hostile'
            ? 'fighter'
            : 'calm';

    const toPlayerX = ctx.playerPos.x - this.worldPos.x;
    const toPlayerZ = ctx.playerPos.z - this.worldPos.z;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);
    const angleToPlayer = Math.atan2(toPlayerX, toPlayerZ);

    // Sight check: react when player aims directly at them!
    if (ctx.playerAimingAtDummyId === this.id && distToPlayer < 28) {
      this.threatMemory = Math.max(this.threatMemory, 5.5);
      if (effectivePersona === 'coward' && this.aiState !== 'flee') {
        this.aiState = 'flee';
        this.say(pick(LINES_PANIC), 'panic', 2.6, ctx.onDummySpeak);
      } else if (effectivePersona === 'fighter' && this.aiState !== 'fight') {
        this.aiState = 'fight';
        this.say(pick(LINES_HOSTILE_WARN), 'hostile', 2.6, ctx.onDummySpeak);
      } else if (effectivePersona === 'calm' && this.speechCooldown <= 0) {
        this.say('Whoa! Easy with that!', 'panic', 2.4, ctx.onDummySpeak);
      }
    }

    // Sight check: notice nearby dead ragdoll bodies
    if (Math.random() < 0.08 && distToPlayer < 35) {
      for (let i = 0; i < ctx.allDummies.length; i++) {
        const other = ctx.allDummies[i];
        if (other.id === this.id || other.isAlive || this.sawCorpseIds.has(other.id)) continue;
        const d = this.worldPos.distanceTo(other.worldPos);
        if (d < 11) {
          this.sawCorpseIds.add(other.id);
          this.threatMemory = Math.max(this.threatMemory, 7);
          if (effectivePersona === 'fighter') {
            this.aiState = 'fight';
            this.say(pick(LINES_HOSTILE_ATTACK), 'hostile', 2.7, ctx.onDummySpeak);
          } else {
            this.aiState = 'flee';
            this.say(pick(LINES_SAW_BODY), 'panic', 2.8, ctx.onDummySpeak);
          }
          break;
        }
      }
    }

    // Hostile mode engages automatically in sight
    if (ctx.behaviorMode === 'hostile' && distToPlayer < 32) {
      this.aiState = 'fight';
    }

    // Transition timers
    this.stateTimer -= dt;
    if (this.aiState === 'idle' || this.aiState === 'walk') {
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.65) {
          this.aiState = 'walk';
          this.stateTimer = 2.5 + Math.random() * 4;
          const r = 4 + Math.random() * 8;
          const ang = Math.random() * Math.PI * 2;
          this.wanderTarget.set(
            THREE.MathUtils.clamp(this.spawnPos.x + Math.cos(ang) * r, ctx.bounds.minX + 1.4, ctx.bounds.maxX - 1.4),
            0,
            THREE.MathUtils.clamp(this.spawnPos.z + Math.sin(ang) * r, ctx.bounds.minZ + 1.4, ctx.bounds.maxZ - 1.4)
          );
        } else {
          this.aiState = 'idle';
          this.stateTimer = 1.6 + Math.random() * 2.8;
        }
      }
      if (this.speechCooldown <= 0 && distToPlayer < 16 && Math.random() < 0.04) {
        this.say(pick(LINES_CALM), 'calm', 2.8, ctx.onDummySpeak);
      }
    } else if (this.aiState === 'alert') {
      this.facingYaw = THREE.MathUtils.lerp(this.facingYaw, angleToPlayer, Math.min(1, dt * 6));
      if (this.threatMemory <= 0) this.aiState = 'idle';
    } else if (this.aiState === 'flee' && this.threatMemory <= 0 && distToPlayer > 14) {
      this.aiState = 'walk';
      this.stateTimer = 2.5;
    }

    let moveX = 0;
    let moveZ = 0;
    let speed = 0;
    let isRunning = false;

    if (this.aiState === 'walk') {
      const dx = this.wanderTarget.x - this.worldPos.x;
      const dz = this.wanderTarget.z - this.worldPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.6) {
        moveX = dx / d;
        moveZ = dz / d;
        speed = 1.55;
        this.facingYaw = Math.atan2(moveX, moveZ);
      } else {
        this.aiState = 'idle';
        this.stateTimer = 1.2 + Math.random() * 2;
      }
    } else if (this.aiState === 'flee') {
      const d = Math.max(0.1, distToPlayer);
      moveX = -toPlayerX / d;
      moveZ = -toPlayerZ / d;
      speed = 4.25;
      isRunning = true;
      this.facingYaw = Math.atan2(moveX, moveZ);
      if (this.speechCooldown <= 0 && distToPlayer < 18) {
        this.say(pick(LINES_PANIC), 'panic', 2.4, ctx.onDummySpeak);
      }
    } else if (this.aiState === 'fight') {
      this.facingYaw = angleToPlayer;
      const desiredRange = 1.65;
      if (distToPlayer > desiredRange) {
        moveX = toPlayerX / Math.max(0.1, distToPlayer);
        moveZ = toPlayerZ / Math.max(0.1, distToPlayer);
        speed = 3.9;
        isRunning = true;
      }

      // Close-quarters melee ONLY (must be right next to player, never far away)
      if (this.attackCooldown <= 0 && distToPlayer < 1.85) {
        this.attackCooldown = 1.15;
        ctx.onDummyAttackPlayer(this, 8, false, this.nodes[NODE_HAND_R].pos);
        if (this.speechCooldown <= 0) {
          this.say('Back off!', 'hostile', 1.4, ctx.onDummySpeak);
        }
      }
    }

    // Move with clean wall/prop collision + bounds clamp
    if (speed > 0.01) {
      const nextX = THREE.MathUtils.clamp(
        this.worldPos.x + moveX * speed * dt,
        ctx.bounds.minX + 0.8,
        ctx.bounds.maxX - 0.8
      );
      const nextZ = THREE.MathUtils.clamp(
        this.worldPos.z + moveZ * speed * dt,
        ctx.bounds.minZ + 0.8,
        ctx.bounds.maxZ - 0.8
      );
      if (!this.collidesWorld(nextX, this.worldPos.z, ctx.colliders)) this.worldPos.x = nextX;
      if (!this.collidesWorld(this.worldPos.x, nextZ, ctx.colliders)) this.worldPos.z = nextZ;
      this.walkPhase += dt * (isRunning ? 13.5 : 7.2);
    } else {
      this.walkPhase += dt * 1.6;
    }

    this.applyStandingPose(speed > 0.01 ? (isRunning ? 1.0 : 0.55) : 0, this.aiState === 'fight');
  }

  private collidesWorld(x: number, z: number, colliders: AABBCollider[]): boolean {
    const r = 0.42;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.maxY < 0.5 || c.minY > 1.8) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private applyStandingPose(moveAmt: number, combatAim: boolean): void {
    const bob = moveAmt > 0 ? Math.abs(Math.sin(this.walkPhase)) * 0.045 * moveAmt : Math.sin(this.walkPhase) * 0.008;
    const legSwing = moveAmt > 0 ? Math.sin(this.walkPhase) * 0.22 * moveAmt : 0;
    const armSwing = moveAmt > 0 ? -Math.sin(this.walkPhase) * 0.24 * moveAmt : 0;
    const raiseHands = this.aiState === 'flee' ? 0.34 : 0;

    const setNode = (idx: number, lx: number, ly: number, lz: number) => {
      const p = this.toWorld(lx, ly, lz);
      this.nodes[idx].pos.copy(p);
      this.nodes[idx].old.copy(p);
    };

    // Kneeling / Hands-Up Surrender Pose (SWAT Arrest!)
    if (this.isSurrendered) {
      setNode(NODE_PELVIS, 0, 0.56, 0);
      setNode(NODE_SPINE, 0, 0.94, 0.04);
      setNode(NODE_NECK, 0, 1.1, 0.05);
      setNode(NODE_HEAD, 0, 1.25, 0.06);
      setNode(NODE_SHOULDER_L, -0.23, 0.98, 0.02);
      setNode(NODE_SHOULDER_R, 0.23, 0.98, 0.02);
      setNode(NODE_ELBOW_L, -0.34, 1.18, 0.06);
      setNode(NODE_HAND_L, -0.11, 1.32, -0.02);
      setNode(NODE_ELBOW_R, 0.34, 1.18, 0.06);
      setNode(NODE_HAND_R, 0.11, 1.32, -0.02);
      setNode(NODE_KNEE_L, -0.13, 0.12, 0.14);
      setNode(NODE_FOOT_L, -0.13, 0.08, -0.24);
      setNode(NODE_KNEE_R, 0.13, 0.12, 0.14);
      setNode(NODE_FOOT_R, 0.13, 0.08, -0.24);
      return;
    }

    // Flashbang Stun Pose (shielding eyes)
    if (this.stunTimer > 0) {
      const sway = Math.sin(this.walkPhase) * 0.04;
      setNode(NODE_PELVIS, sway, 0.9, 0);
      setNode(NODE_SPINE, sway, 1.26, -0.06);
      setNode(NODE_NECK, sway, 1.42, -0.08);
      setNode(NODE_HEAD, sway, 1.56, -0.09);
      setNode(NODE_SHOULDER_L, -0.24 + sway, 1.3, -0.05);
      setNode(NODE_SHOULDER_R, 0.24 + sway, 1.3, -0.05);
      setNode(NODE_ELBOW_L, -0.28 + sway, 1.42, 0.18);
      setNode(NODE_HAND_L, -0.06 + sway, 1.56, 0.14);
      setNode(NODE_ELBOW_R, 0.28 + sway, 1.42, 0.18);
      setNode(NODE_HAND_R, 0.06 + sway, 1.56, 0.14);
      setNode(NODE_KNEE_L, -0.12, 0.5, 0.04);
      setNode(NODE_FOOT_L, -0.12, 0.08, 0.04);
      setNode(NODE_KNEE_R, 0.12, 0.5, 0.04);
      setNode(NODE_FOOT_R, 0.12, 0.08, 0.04);
      return;
    }

    setNode(NODE_PELVIS, 0, 0.94 + bob, 0);
    setNode(NODE_SPINE, 0, 1.32 + bob, combatAim ? 0.03 : 0);
    setNode(NODE_NECK, 0, 1.48 + bob, combatAim ? 0.04 : 0);
    setNode(NODE_HEAD, 0, 1.63 + bob, combatAim ? 0.05 : 0);

    setNode(NODE_SHOULDER_L, -0.24, 1.35 + bob, 0);
    setNode(NODE_SHOULDER_R, 0.24, 1.35 + bob, 0);

    setNode(NODE_ELBOW_L, -0.31, 1.08 + bob + raiseHands * 0.55, 0.04 + armSwing * 0.5 + raiseHands * 0.12);
    setNode(NODE_HAND_L, -0.32, 0.82 + bob + raiseHands * 1.15, 0.08 + armSwing + raiseHands * 0.22);

    if (combatAim && this.hasSidearm) {
      setNode(NODE_ELBOW_R, 0.24, 1.24 + bob, 0.22);
      setNode(NODE_HAND_R, 0.14, 1.32 + bob, 0.48);
    } else if (combatAim) {
      setNode(NODE_ELBOW_R, 0.28, 1.22 + bob, 0.16);
      setNode(NODE_HAND_R, 0.22, 1.32 + bob + Math.sin(this.walkPhase * 2) * 0.06, 0.34);
    } else {
      setNode(NODE_ELBOW_R, 0.31, 1.08 + bob + raiseHands * 0.55, 0.04 - armSwing * 0.5 + raiseHands * 0.12);
      setNode(NODE_HAND_R, 0.32, 0.82 + bob + raiseHands * 1.15, 0.08 - armSwing + raiseHands * 0.22);
    }

    setNode(NODE_KNEE_L, -0.12, 0.51 + Math.max(0, legSwing * 0.2), 0.02 + legSwing * 0.7);
    setNode(NODE_FOOT_L, -0.12, 0.08 + Math.max(0, legSwing * 0.38), 0.04 + legSwing * 1.25);

    setNode(NODE_KNEE_R, 0.12, 0.51 + Math.max(0, -legSwing * 0.2), 0.02 - legSwing * 0.7);
    setNode(NODE_FOOT_R, 0.12, 0.08 + Math.max(0, -legSwing * 0.38), 0.04 - legSwing * 1.25);
  }

  public addWoundDecal(worldPoint: THREE.Vector3, worldNormal: THREE.Vector3, targetMesh: THREE.Mesh, size = 0.065): void {
    if (this.woundMeshes.length >= this.maxWounds) {
      const oldest = this.woundMeshes.shift()!;
      oldest.parent?.remove(oldest);
      oldest.geometry.dispose();
    }
    const wound = new THREE.Mesh(
      new THREE.CircleGeometry(size, 8),
      new THREE.MeshStandardMaterial({
        color: '#460205',
        roughness: 0.18,
        metalness: 0.12,
        emissive: '#280103',
        emissiveIntensity: 0.42,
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
    hitMesh: THREE.Mesh,
    onSpeak?: (d: RagdollDummy, t: string, m: 'calm' | 'panic' | 'hostile' | 'pain') => void
  ): { killed: boolean; dismembered: boolean; detachedMesh?: THREE.Object3D; detachedPos?: THREE.Vector3; stumpNode?: number } {
    const mult = zone === 'head' ? 2.8 : zone === 'chest' ? 1.2 : zone === 'stomach' ? 1.05 : 0.72;
    const totalDmg = damage * mult;
    this.health -= totalDmg;
    this.lastHitZone = zone;
    this.hitFlash = 0.16;
    const wasAlive = this.isAlive;

    // Gradually stain shirt/skin darker crimson as damage piles on
    if (goreLevel !== 'off') {
      const bloodFactor = Math.min(0.65, (1 - Math.max(0, this.health) / this.maxHealth) * 0.75);
      this.limbMatShirt.color.copy(this.baseShirtColor).lerp(new THREE.Color('#5a0709'), bloodFactor * 0.75);
      if (zone === 'head') {
        this.headMat.color.copy(this.baseSkinColor).lerp(new THREE.Color('#6b080a'), 0.45);
      }
      const normal = dir.clone().negate();
      this.addWoundDecal(hitPoint, normal, hitMesh, zone === 'head' ? 0.068 : 0.082);
    }

    this.isRagdoll = true;
    this.bleedTimer = Math.max(this.bleedTimer, goreLevel === 'extreme' ? 14 : 9);
    this.twitchTimer = Math.max(this.twitchTimer, 2.2);
    this.spurtTimer = Math.max(this.spurtTimer, goreLevel === 'extreme' ? 4.5 : goreLevel === 'realistic' ? 2.6 : 0.8);
    this.spurtNodeIdx = this.zoneToPrimaryNode(zone);

    if (this.health <= 0 || zone === 'head') {
      this.isAlive = false;
    }

    if (wasAlive && zone !== 'head' && onSpeak) {
      this.say(pick(LINES_PAIN), 'pain', 2.0, onSpeak);
    }

    // Heavier, punchier ballistic knockback impulse
    const impulseScale = knockback * 0.026;
    const imp = dir.clone().normalize().multiplyScalar(impulseScale);
    const nodeIdx = this.zoneToPrimaryNode(zone);
    this.applyImpulse(nodeIdx, imp);
    this.applyImpulse(NODE_SPINE, imp.clone().multiplyScalar(0.36));
    this.applyImpulse(NODE_PELVIS, imp.clone().multiplyScalar(0.18));

    let dismembered = false;
    let detachedMesh: THREE.Object3D | undefined;
    let detachedPos: THREE.Vector3 | undefined;
    let stumpNode: number | undefined;

    if (allowDismember && goreLevel !== 'off' && goreLevel !== 'low') {
      const segs = this.segments.filter((s) => s.name === zone && !s.detached && !s.isNeck);
      const dmgThreshold = zone === 'head' ? 48 : 54;
      const shouldSever =
        zone !== 'chest' &&
        zone !== 'stomach' &&
        (totalDmg >= dmgThreshold || (goreLevel === 'extreme' && Math.random() < 0.72));

      if (shouldSever && segs.length > 0) {
        dismembered = true;
        if (zone === 'head' && this.headAttached) {
          this.headAttached = false;
          this.segments.forEach((s) => {
            if (s.name === 'head') {
              s.detached = true;
              s.mesh.visible = false;
            }
          });
          detachedPos = this.nodes[NODE_HEAD].pos.clone();
          detachedMesh = this.createSeveredHead();
          stumpNode = NODE_NECK;
          this.spurtNodeIdx = NODE_NECK;
          this.spurtTimer = goreLevel === 'extreme' ? 7.5 : 4.5;
          this.addBoneStump(NODE_NECK, 0.072, 0.11);
          this.constraints.forEach((c) => {
            if (c.a === NODE_HEAD || c.b === NODE_HEAD) c.active = false;
          });
          this.isAlive = false;
        } else if (zone !== 'head') {
          const seg = segs[segs.length - 1];
          seg.detached = true;
          seg.mesh.visible = false;
          detachedPos = this.nodes[seg.nodeB].pos.clone();
          detachedMesh = this.createSeveredLimb(zone);
          stumpNode = seg.nodeA;
          this.spurtNodeIdx = seg.nodeA;
          this.spurtTimer = goreLevel === 'extreme' ? 6.0 : 3.5;
          this.addBoneStump(seg.nodeA, 0.06, 0.075);
          this.constraints.forEach((c) => {
            if ((c.a === seg.nodeA && c.b === seg.nodeB) || (c.b === seg.nodeA && c.a === seg.nodeB)) {
              c.active = false;
            }
          });
          if (zone === 'legL' || zone === 'legR') this.isAlive = false;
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
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.18, length, 8), this.fleshMat);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, length * 1.55, 6), this.boneMat);
    bone.position.y = length * 0.5;
    stump.add(bone);
    stump.userData = { stumpNode: nodeIdx };
    this.group.add(stump);
    const seg = this.segments.find((s) => s.nodeA === nodeIdx && !s.stumpMesh);
    if (seg) seg.stumpMesh = stump;
  }

  private createSeveredHead(): THREE.Group {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.22), this.headMat.clone());
    head.castShadow = true;
    g.add(head);
    const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.05, 8), this.fleshMat);
    neckCap.position.y = -0.13;
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.095, 6), this.boneMat);
    spine.position.y = -0.175;
    g.add(neckCap, spine);
    return g;
  }

  private createSeveredLimb(zone: BodyZone): THREE.Mesh {
    const isArm = zone === 'armL' || zone === 'armR';
    const mat = isArm ? this.headMat : this.limbMatPants;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(isArm ? 0.05 : 0.068, isArm ? 0.044 : 0.058, isArm ? 0.3 : 0.44, 8), mat);
    limb.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 7), this.fleshMat);
    cap.position.y = isArm ? 0.15 : 0.22;
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.085, 6), this.boneMat);
    bone.position.y = isArm ? 0.195 : 0.265;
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

  public step(dt: number, colliders: AABBCollider[], floorY = 0, gravityScale = 1): void {
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.limbMatShirt.emissive.setHex(this.hitFlash > 0 ? 0x520608 : 0x000000);
    }
    if (this.bleedTimer > 0) this.bleedTimer = Math.max(0, this.bleedTimer - dt);
    if (this.spurtTimer > 0) this.spurtTimer = Math.max(0, this.spurtTimer - dt);

    if (!this.isRagdoll) {
      this.syncMeshes();
      return;
    }

    // Subtle realistic death twitching for wounded ragdolls
    if (this.twitchTimer > 0) {
      this.twitchTimer = Math.max(0, this.twitchTimer - dt);
      if (Math.random() < 0.08) {
        const limbIdx = Math.random() > 0.5 ? NODE_HAND_L : Math.random() > 0.5 ? NODE_HAND_R : NODE_FOOT_L;
        this.applyImpulse(limbIdx, new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.06, (Math.random() - 0.5) * 0.08));
      }
    }

    const gravity = -20.5 * gravityScale * dt * dt;
    const drag = gravityScale < 0.5 ? 0.992 : 0.985;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      _tmpA.copy(n.pos).sub(n.old).multiplyScalar(drag);
      n.old.copy(n.pos);
      n.pos.add(_tmpA);
      n.pos.y += gravity;
    }

    // 8 solver iterations keeps head/neck/limbs rock-solid connected with zero stretching!
    for (let iter = 0; iter < 8; iter++) {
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
        na.pos.addScaledVector(_tmpB, diff * wa * 0.96);
        nb.pos.addScaledVector(_tmpB, -diff * wb * 0.96);
      }

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.pos.y - n.radius < floorY) {
          n.pos.y = floorY + n.radius;
          const vx = n.pos.x - n.old.x;
          const vz = n.pos.z - n.old.z;
          n.old.x = n.pos.x - vx * 0.6;
          n.old.z = n.pos.z - vz * 0.6;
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

    this.worldPos.set(this.nodes[NODE_PELVIS].pos.x, 0, this.nodes[NODE_PELVIS].pos.z);
    this.syncMeshes();
  }

  private syncMeshes(): void {
    // Sync joint spheres
    for (let i = 0; i < this.joints.length; i++) {
      const j = this.joints[i];
      j.mesh.position.copy(this.nodes[j.nodeIdx].pos);
    }

    // Sync sidearm prop in right hand when alive
    if (this.sidearmGroup && this.isAlive && !this.isRagdoll) {
      this.sidearmGroup.visible = this.aiState === 'fight';
      this.sidearmGroup.position.copy(this.nodes[NODE_HAND_R].pos);
      this.sidearmGroup.rotation.set(0, this.facingYaw, 0);
    }

    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.stumpMesh) {
        seg.stumpMesh.position.copy(this.nodes[seg.nodeA].pos);
      }
      if (seg.detached) continue;
      const a = this.nodes[seg.nodeA].pos;
      const b = this.nodes[seg.nodeB].pos;
      if (seg.mesh === this.headMeshRef) {
        seg.mesh.position.copy(b);
        if (!this.isRagdoll) {
          seg.mesh.rotation.set(0, this.facingYaw, 0);
        } else {
          _tmpDir.subVectors(b, a);
          if (_tmpDir.lengthSq() > 0.00001) {
            _tmpDir.normalize();
            _quat.setFromUnitVectors(_upVec, _tmpDir);
            seg.mesh.quaternion.copy(_quat);
          }
        }
      } else {
        seg.mesh.position.copy(a).add(b).multiplyScalar(0.5);
        _tmpDir.subVectors(b, a);
        if (_tmpDir.lengthSq() > 0.00001) {
          _tmpDir.normalize();
          _quat.setFromUnitVectors(_upVec, _tmpDir);
          seg.mesh.quaternion.copy(_quat);
        }
        if (!this.isRagdoll && seg.name === 'chest' && !seg.isNeck) {
          seg.mesh.rotation.y = this.facingYaw;
        }
      }
    }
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
    this.joints.forEach((j) => j.mesh.geometry.dispose());
    this.limbMatShirt.dispose();
    this.limbMatPants.dispose();
    this.headMat.dispose();
    this.hairMat.dispose();
    this.beltMat.dispose();
    this.bootMat.dispose();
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
  private maxDrops = 950;
  private decals: THREE.Mesh[] = [];
  private maxDecals = 320;
  private pools: BloodPool[] = [];
  private maxPools = 36;
  private gibs: GibChunk[] = [];
  private decalGeo = new THREE.PlaneGeometry(1, 1);
  private chunkGeo = new THREE.DodecahedronGeometry(0.055, 0);
  private chunkMatMeat = new THREE.MeshStandardMaterial({ color: '#70060a', roughness: 0.25, metalness: 0.1 });
  private chunkMatBone = new THREE.MeshStandardMaterial({ color: '#e6dece', roughness: 0.62 });

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.splatTextures = [
      createBloodSplatTexture(0),
      createBloodSplatTexture(1),
      createBloodSplatTexture(2),
      createBloodSplatTexture(3),
    ];
    this.poolTexture = createBloodPoolTexture();

    const dropGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    const dropMat = new THREE.MeshStandardMaterial({
      color: '#7e060a',
      roughness: 0.16,
      metalness: 0.14,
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
        ? isHeadshot ? 14 : 8
        : goreLevel === 'realistic'
          ? isHeadshot ? 48 : 28
          : isHeadshot ? 88 : 52;

    const dir = bulletDir.clone().normalize();
    for (let i = 0; i < count; i++) {
      const isMist = i % 3 === 0;
      const spread = isMist ? 0.85 : 0.56;
      const speed = (isMist ? 2.2 : 4.6) + Math.random() * (isHeadshot ? 6.8 : 4.2);
      const vel = dir.clone().multiplyScalar(speed);
      vel.x += (Math.random() - 0.5) * spread * speed;
      vel.y += (Math.random() * 0.72 - 0.1) * speed * 0.68;
      vel.z += (Math.random() - 0.5) * spread * speed;

      if (i % 5 === 0) vel.multiplyScalar(-0.42);

      if (this.bloodDrops.length >= this.maxDrops) {
        this.bloodDrops.shift();
      }
      this.bloodDrops.push({
        pos: point.clone(),
        vel,
        scale: isMist ? 1.85 + Math.random() * 1.5 : 0.65 + Math.random() * 1.1,
        life: 0.55 + Math.random() * 1.0,
        isMist,
      });
    }

    // Extra fleshy & bone fragment gib chunks on headshots or extreme gore
    if (goreLevel !== 'low' && (isHeadshot || goreLevel === 'extreme')) {
      const chunkCount = isHeadshot ? (goreLevel === 'extreme' ? 8 : 4) : 3;
      for (let c = 0; c < chunkCount; c++) {
        const isBone = c % 3 === 0;
        const m = new THREE.Mesh(this.chunkGeo, isBone ? this.chunkMatBone : this.chunkMatMeat);
        const s = 0.6 + Math.random() * 0.9;
        m.scale.set(s, s * 0.8, s * 1.1);
        m.castShadow = true;
        this.addGib(m, point.clone(), dir, 4.2 + Math.random() * 4.5);
      }
    }

    if (spawnPool && this.pools.length < this.maxPools && goreLevel !== 'low') {
      const hasPool = this.pools.some((p) => p.dummy.id === dummy.id);
      if (!hasPool) {
        const mat = new THREE.MeshStandardMaterial({
          map: this.poolTexture,
          transparent: true,
          opacity: 0.95,
          roughness: 0.12,
          metalness: 0.18,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const m = new THREE.Mesh(this.decalGeo, mat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.random() * Math.PI * 2;
        m.position.set(point.x, 0.014, point.z);
        m.scale.set(0.12, 0.12, 1);
        this.scene.add(m);
        this.pools.push({
          mesh: m,
          targetScale: (goreLevel === 'extreme' ? 2.65 : 1.7) + Math.random() * 0.6,
          scale: 0.14,
          growSpeed: 0.34 + Math.random() * 0.18,
          sourceNodeIdx: NODE_SPINE,
          dummy,
        });
      }
    }
  }

  public addGib(mesh: THREE.Object3D, pos: THREE.Vector3, impulseDir: THREE.Vector3, speed: number): void {
    mesh.position.copy(pos);
    this.scene.add(mesh);
    const vel = impulseDir.clone().normalize().multiplyScalar(speed);
    vel.y += 2.8 + Math.random() * 2.5;
    vel.x += (Math.random() - 0.5) * 3.0;
    vel.z += (Math.random() - 0.5) * 3.0;
    this.gibs.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(Math.random() * 16 - 8, Math.random() * 16 - 8, Math.random() * 16 - 8),
      life: 18,
      bleedTimer: 3.0,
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
      opacity: 0.94,
      roughness: 0.16,
      metalness: 0.12,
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
      opacity: 0.92,
      roughness: 0.22,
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

  public update(dt: number, decalsEnabled: boolean, dummies: RagdollDummy[], goreLevel: GoreLevel, gravityScale = 1): void {
    if (goreLevel !== 'off') {
      const nowSec = performance.now() * 0.008;
      for (let i = 0; i < dummies.length; i++) {
        const d = dummies[i];
        // Rhythmic arterial spurt arcing from severed stumps / wounds!
        if (d.spurtTimer > 0) {
          const pulse = Math.sin(nowSec + d.id * 1.7) > 0.15;
          if (pulse && Math.random() < (goreLevel === 'extreme' ? 0.72 : 0.44)) {
            const p = d.nodes[d.spurtNodeIdx].pos;
            if (this.bloodDrops.length < this.maxDrops) {
              this.bloodDrops.push({
                pos: new THREE.Vector3(p.x, p.y + 0.04, p.z),
                vel: new THREE.Vector3((Math.random() - 0.5) * 1.9, 2.2 + Math.random() * 1.9, (Math.random() - 0.5) * 1.9),
                scale: 0.95 + Math.random() * 0.75,
                life: 0.95,
                isMist: false,
              });
            }
          }
        }
        // Slow oozing bleed drips
        if (d.bleedTimer > 0 && Math.random() < (goreLevel === 'extreme' ? 0.42 : 0.2)) {
          const p = d.nodes[NODE_SPINE].pos;
          if (this.bloodDrops.length < this.maxDrops) {
            this.bloodDrops.push({
              pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.22, p.y, p.z + (Math.random() - 0.5) * 0.22),
              vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 0.9, (Math.random() - 0.5) * 1.5),
              scale: 0.8 + Math.random() * 0.6,
              life: 0.85,
              isMist: false,
            });
          }
        }
      }
    }

    let visible = 0;
    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const b = this.bloodDrops[i];
      b.life -= dt;
      b.vel.y -= 17.5 * gravityScale * dt;
      b.vel.multiplyScalar(1 - Math.min(0.4, dt * (b.isMist ? 2.4 : 0.28)));
      b.pos.addScaledVector(b.vel, dt);

      if (b.pos.y <= 0.01) {
        if (decalsEnabled && !b.isMist && Math.random() < 0.46) {
          this.spawnFloorDecal(b.pos.x, 0, b.pos.z, 0.3 + Math.random() * 0.52);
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

    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      g.life -= dt;
      g.vel.y -= 18.5 * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      g.mesh.rotation.x += g.angVel.x * dt;
      g.mesh.rotation.y += g.angVel.y * dt;
      g.mesh.rotation.z += g.angVel.z * dt;
      if (g.mesh.position.y < 0.075) {
        g.mesh.position.y = 0.075;
        if (Math.abs(g.vel.y) > 1.1 && decalsEnabled) {
          this.spawnFloorDecal(g.mesh.position.x, 0, g.mesh.position.z, 0.48 + Math.random() * 0.25);
        }
        g.vel.y *= -0.28;
        g.vel.x *= 0.65;
        g.vel.z *= 0.65;
        g.angVel.multiplyScalar(0.68);
      }
      if (g.bleedTimer > 0 && Math.random() < 0.34) {
        g.bleedTimer -= dt;
        if (this.bloodDrops.length < this.maxDrops) {
          this.bloodDrops.push({
            pos: g.mesh.position.clone(),
            vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 1.3, (Math.random() - 0.5) * 1.5),
            scale: 0.95,
            life: 0.55,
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
    this.chunkGeo.dispose();
    this.chunkMatMeat.dispose();
    this.chunkMatBone.dispose();
    this.splatTextures.forEach((t) => t.dispose());
    this.poolTexture.dispose();
  }
}
