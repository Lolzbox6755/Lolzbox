import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TacticalAudio } from './audio';
import { buildCharacterModel } from './characterModel';
import { buildMap, type BuiltMap } from './mapBuilder';
import { GoreSystem, NODE_HEAD, RagdollDummy, type BodyZone, type DummyPersonality } from './ragdoll';
import { MAP_LOOKUP } from './mapsData';
import { SCENARIO_MAP } from './scenariosData';
import { buildWeaponModel, type BuiltWeaponModel } from './weaponModels';
import { computeWeaponStats, WEAPON_MAP, WEAPONS } from './weaponsData';
import {
  DEFAULT_MODS,
  STREAM_CHAT_BAG,
  STREAM_CHAT_EXPLOSION,
  STREAM_CHAT_HEADSHOT,
  STREAM_CHAT_IDLE,
  STREAM_CHAT_KILL,
  STREAM_USERS,
} from './modsData';
import type {
  CharacterConfig,
  DummyBehaviorMode,
  GameMode,
  GameSettings,
  HudTelemetry,
  MapId,
  ModsState,
  ScenarioId,
  ScreenId,
  SpeechBubbleData,
  StreamComment,
  WeaponAttachments,
  WeaponId,
} from './types';

interface ShellCasing {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
  bounced: boolean;
}

interface Tracer {
  line: THREE.Line;
  life: number;
}

interface Spark {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

interface DroppedMag {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
}

interface ExplosionFx {
  mesh: THREE.Mesh;
  light: THREE.PointLight;
  age: number;
  maxAge: number;
  maxScale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudTelemetry) => void;
  onUnlockPause?: () => void;
}

const _vec = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private isSoftwareGl: boolean;
  private audio = new TacticalAudio();
  private callbacks: EngineCallbacks;

  private mode: ScreenId = 'menu';
  private frameId = 0;
  private lastTime = performance.now();
  private disposed = false;

  // Showcase / Preview groups
  private showcaseGroup = new THREE.Group();
  private characterPreview: THREE.Group | null = null;
  private weaponPreview: THREE.Group | null = null;
  private showcaseTurntableAngle = 0.25;
  private showcasePitch = 0.14;
  private isDraggingShowcase = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private showcaseKeyLight: THREE.DirectionalLight;
  private showcaseHemi: THREE.HemisphereLight;
  private pedestalMesh: THREE.Mesh;

  // Gameplay state
  private map: BuiltMap | null = null;
  private mapId: MapId = 'range';
  private gore: GoreSystem | null = null;
  private dummies: RagdollDummy[] = [];
  private nextDummyId = 1;
  private loadout: WeaponId[] = ['ak47', 'aa12', 'm82', 'rpg7', 'revolver'];
  private activeSlot = 0;
  private equippedWeaponId: WeaponId = 'ak47';
  private armed = false;
  private attachmentsMap: Record<WeaponId, WeaponAttachments>;
  private characterConfig: CharacterConfig;
  private settings: GameSettings;
  private mods: ModsState = { ...DEFAULT_MODS };

  // Weapon ammo state per weapon id
  private ammoState = new Map<WeaponId, { inMag: number; reserve: number }>();
  private viewModelGroup = new THREE.Group();
  private bagViewModel = new THREE.Group();
  private viewModel: BuiltWeaponModel | null = null;
  private muzzleFlashMesh: THREE.Mesh;
  private muzzleLight: THREE.PointLight;
  private muzzleFlashTimer = 0;
  private minigunSpinVel = 0;
  private laserLine: THREE.Line;
  private laserDot: THREE.Mesh;

  // Player physics & look
  private playerPos = new THREE.Vector3(0, 1.65, 11);
  private playerVelY = 0;
  private isGrounded = true;
  private isCrouching = false;
  private yaw = 0;
  private pitch = 0;
  private keys = new Set<string>();
  private pointerLocked = false;
  private isDraggingLook = false;
  private firingHeld = false;
  private isAds = false;
  private adsBlend = 0;
  private fireCooldown = 0;
  private recoilKick = 0;
  private recoilRecoverPitch = 0;
  private bobTimer = 0;
  private footstepAccum = 0;
  private shakeAmp = 0;

  // Reload state machine
  private isReloading = false;
  private reloadTimer = 0;
  private reloadDuration = 2.0;
  private reloadStagesTriggered = new Set<string>();
  private pumpAnimTimer = 0;
  private boltCycleTimer = 0;

  // Effects pools
  private shells: ShellCasing[] = [];
  private shellGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.032, 6);
  private shellMat = new THREE.MeshStandardMaterial({ color: '#d4af4c', metalness: 0.92, roughness: 0.25 });
  private tracers: Tracer[] = [];
  private sparks: Spark[] = [];
  private sparkMesh: THREE.InstancedMesh;
  private bulletHoles: THREE.Mesh[] = [];
  private holeGeo = new THREE.CircleGeometry(0.038, 6);
  private holeMat = new THREE.MeshBasicMaterial({ color: '#111215', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  private droppedMags: DroppedMag[] = [];
  private explosions: ExplosionFx[] = [];
  private explosionGeo = new THREE.SphereGeometry(0.6, 12, 10);

  // Gameplay stats / flags
  private gameMode: GameMode = 'standard';
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerHurtFlash = 0;
  private playerRegenDelay = 0;
  private isSlowMo = false;
  private killSlowMoTimer = 0;
  private bagOpen = false;
  private kills = 0;
  private headshots = 0;
  private rangeScore = 0;
  private hitMarker: HudTelemetry['hitMarker'] = 'none';
  private hitMarkerTimer = 0;
  private lastHitZone = '';
  private hudThrottle = 0;
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private raycaster = new THREE.Raycaster();
  private touchMoveVec = { x: 0, y: 0 };
  private touchLookDelta = { x: 0, y: 0 };
  private projVec = new THREE.Vector3();

  // Live Stream Mod simulation
  private streamViewers = 84;
  private streamLikes = 214;
  private streamElapsed = 0;
  private streamCommentTimer = 1.6;
  private streamNextId = 1;
  private streamComments: StreamComment[] = [];

  // SWAT & Tactical Scenario state
  private scenarioId: ScenarioId | null = null;
  private scenarioTitle = '';
  private scenarioObjective = '';
  private criminalsTotal = 0;
  private hostagesTotal = 0;
  private suspectsArrested = 0;
  private swatScore = 0;
  private missionStatus: HudTelemetry['missionStatus'] = 'none';
  private missionElapsed = 0;
  private flashbangCount = 0;
  private breachFlash = 0;
  private lastCallout = '';
  private calloutTimer = 0;

  constructor(
    container: HTMLElement,
    characterConfig: CharacterConfig,
    loadout: WeaponId[],
    attachmentsMap: Record<WeaponId, WeaponAttachments>,
    settings: GameSettings,
    callbacks: EngineCallbacks,
    mods: ModsState = { ...DEFAULT_MODS }
  ) {
    this.container = container;
    this.characterConfig = characterConfig;
    this.loadout = loadout;
    this.attachmentsMap = attachmentsMap;
    this.settings = settings;
    this.mods = { ...mods };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1016);
    this.scene.fog = new THREE.Fog(0x0d1016, 12, 34);

    this.camera = new THREE.PerspectiveCamera(
      settings.fov,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.05,
      260
    );
    this.scene.add(this.camera);

    // Studio RoomEnvironment reflection map
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Showcase hangar lighting & pedestal
    this.showcaseHemi = new THREE.HemisphereLight(0x9fb8d8, 0x262020, 0.85);
    this.showcaseKeyLight = new THREE.DirectionalLight(0xffe0b5, 2.2);
    this.showcaseKeyLight.position.set(4, 7, 5);
    this.showcaseKeyLight.castShadow = !this.isSoftwareGl;
    this.showcaseKeyLight.shadow.mapSize.set(1024, 1024);
    this.showcaseKeyLight.shadow.camera.left = -4;
    this.showcaseKeyLight.shadow.camera.right = 4;
    this.showcaseKeyLight.shadow.camera.top = 4;
    this.showcaseKeyLight.shadow.camera.bottom = -4;
    const rim = new THREE.DirectionalLight(0xe85d04, 0.9);
    rim.position.set(-4, 4, -4);
    this.showcaseGroup.add(this.showcaseHemi, this.showcaseKeyLight, rim);

    const pedGeo = new THREE.CylinderGeometry(1.55, 1.72, 0.16, 24);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.42, metalness: 0.45 });
    this.pedestalMesh = new THREE.Mesh(pedGeo, pedMat);
    this.pedestalMesh.position.y = -0.08;
    this.pedestalMesh.receiveShadow = true;
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.02, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#e85d04' })
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.005;
    this.pedestalMesh.add(ringMesh);
    this.showcaseGroup.add(this.pedestalMesh);
    this.scene.add(this.showcaseGroup);

    // Sparks instanced mesh
    const sparkGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);
    const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffbe6b' });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, 120);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.count = 0;
    this.scene.add(this.sparkMesh);

    // Upgraded spiky star muzzle flash + brighter warm blast light
    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.125, 0),
      new THREE.MeshBasicMaterial({ color: '#ffdd82', transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const spikeA = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.28, 5),
      new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    spikeA.rotation.x = Math.PI / 2;
    const spikeB = spikeA.clone();
    spikeB.rotation.set(0, 0, Math.PI / 2);
    this.muzzleFlashMesh.add(spikeA, spikeB);
    this.muzzleFlashMesh.visible = false;
    this.muzzleLight = new THREE.PointLight(0xffb14d, 0, 12);
    this.viewModelGroup.add(this.muzzleFlashMesh, this.muzzleLight);
    this.camera.add(this.viewModelGroup);

    // 3D Tactical Duffel Bag held on spawn before pulling out a weapon
    this.buildBagViewModel();
    this.bagViewModel.visible = false;
    this.camera.add(this.bagViewModel);

    // Laser beam
    const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -10)]);
    this.laserLine = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.6 })
    );
    this.laserLine.visible = false;
    this.scene.add(this.laserLine);
    this.laserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#4ade80' })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    this.audio.setVolumes(settings.masterVolume, settings.sfxVolume);
    this.rebuildShowcaseCharacter();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'playing') e.preventDefault();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked) {
      this.firingHeld = false;
      this.isAds = false;
    }
    this.emitHud();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.mode === 'character' || this.mode === 'gunsmith' || this.mode === 'menu' || this.mode === 'loadout' || this.mode === 'mode' || this.mode === 'mods') {
      this.isDraggingShowcase = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      return;
    }
    if (this.mode === 'playing' && !this.bagOpen) {
      if (e.button === 2) {
        this.isAds = true;
        return;
      }
      // Request pointer lock on desktop mouse click; fallback drag-look still works seamlessly if denied!
      if (!this.pointerLocked && e.pointerType === 'mouse' && this.renderer.domElement.requestPointerLock) {
        try {
          const promise = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          promise?.catch?.(() => {});
        } catch {
          // iframe may disallow pointer lock — fallback drag look handles it
        }
      }
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      if (e.button === 0) {
        this.firingHeld = true;
        this.tryFire();
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isDraggingShowcase && (this.mode === 'character' || this.mode === 'gunsmith' || this.mode === 'menu' || this.mode === 'loadout' || this.mode === 'mode' || this.mode === 'mods')) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.showcaseTurntableAngle += dx * 0.01;
      this.showcasePitch = THREE.MathUtils.clamp(this.showcasePitch + dy * 0.006, -0.35, 0.55);
      return;
    }
    if (this.mode !== 'playing' || this.bagOpen) return;
    const sens = 0.0022 * this.settings.mouseSensitivity;
    const invert = this.settings.invertY ? -1 : 1;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens * invert, -1.42, 1.42);
    } else if (this.isDraggingLook && e.pointerType === 'mouse') {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.yaw -= dx * sens * 1.3;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * 1.3 * invert, -1.42, 1.42);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.isDraggingShowcase = false;
    this.isDraggingLook = false;
    if (e.button === 0) this.firingHeld = false;
    if (e.button === 2) this.isAds = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.mode !== 'playing') return;
    const code = e.code;
    this.keys.add(code);
    if (code === 'KeyR' && !this.bagOpen) {
      this.startReload();
    } else if (code === 'KeyB' || code === 'Tab') {
      e.preventDefault();
      this.toggleBag();
    } else if (code === 'KeyT') {
      this.toggleSlowMo();
    } else if (code === 'KeyF' && !this.bagOpen) {
      this.spawnDummyInFront();
    } else if (code === 'KeyG' && !this.bagOpen) {
      this.throwFlashbang();
    } else if (code === 'KeyE' && !this.bagOpen) {
      this.shoutCompliance();
    } else if (code === 'KeyC') {
      this.isCrouching = !this.isCrouching;
    } else if (code === 'Digit1') {
      this.switchSlot(0);
    } else if (code === 'Digit2') {
      this.switchSlot(1);
    } else if (code === 'Digit3') {
      this.switchSlot(2);
    } else if (code === 'Digit4') {
      this.switchSlot(3);
    } else if (code === 'Digit5') {
      this.switchSlot(4);
    } else if (code === 'Space' && this.isGrounded && !this.bagOpen) {
      this.playerVelY = 6.2;
      this.isGrounded = false;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  // --- Public API called from React ---

  public setMode(mode: ScreenId): void {
    this.mode = mode;
    if (mode === 'playing') {
      this.showcaseGroup.visible = false;
      this.viewModelGroup.visible = this.armed;
      this.bagViewModel.visible = !this.armed;
      if (this.map) {
        this.scene.background = new THREE.Color(this.map.skyColor);
        this.scene.fog = new THREE.Fog(this.map.fogColor, this.map.fogNear, this.map.fogFar);
        this.map.group.visible = true;
      }
      this.gore && (this.laserLine.visible = false);
      this.emitHud();
    } else {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.firingHeld = false;
      this.isAds = false;
      this.bagOpen = false;
      this.showcaseGroup.visible = true;
      this.viewModelGroup.visible = false;
      this.bagViewModel.visible = false;
      this.laserLine.visible = false;
      this.laserDot.visible = false;
      if (this.map) this.map.group.visible = false;
      this.scene.background = new THREE.Color(0x0d1016);
      this.scene.fog = new THREE.Fog(0x0d1016, 10, 28);
      if (mode === 'gunsmith') {
        this.pedestalMesh.visible = false;
        if (this.characterPreview) this.characterPreview.visible = false;
        if (this.weaponPreview) this.weaponPreview.visible = true;
        this.showcaseTurntableAngle = -0.65;
        this.showcasePitch = 0.08;
      } else {
        this.pedestalMesh.visible = true;
        if (this.characterPreview) this.characterPreview.visible = true;
        if (this.weaponPreview) this.weaponPreview.visible = false;
        if (mode === 'character') {
          this.showcaseTurntableAngle = 0.35;
          this.showcasePitch = 0.1;
        }
      }
    }
  }

  public updateCharacter(cfg: CharacterConfig): void {
    this.characterConfig = cfg;
    this.rebuildShowcaseCharacter();
  }

  public setGameMode(mode: GameMode): void {
    this.gameMode = mode;
    this.emitHud();
  }

  public setDummyBehavior(behavior: DummyBehaviorMode): void {
    this.settings = { ...this.settings, dummyBehavior: behavior };
    this.emitHud();
  }

  public toggleDummyVoices(): void {
    this.settings = { ...this.settings, dummyVoices: !this.settings.dummyVoices };
    this.emitHud();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.audio.setVolumes(settings.masterVolume, settings.sfxVolume);
    if (this.mode === 'playing' && !this.isAds) {
      this.camera.fov = settings.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  public updateMods(mods: ModsState): void {
    const wasStreaming = this.mods.livestream;
    const prevBig = this.mods.bigDummies;
    this.mods = { ...mods };
    if (mods.livestream && !wasStreaming) {
      this.streamViewers = 64 + Math.floor(Math.random() * 80);
      this.streamLikes = 140 + Math.floor(Math.random() * 120);
      this.streamElapsed = 0;
      this.streamComments = [];
      this.pushStreamComment(STREAM_CHAT_IDLE);
      this.pushStreamComment(['LIVE IS UP!! W STREAM', 'yo open the bag bro!']);
    }
    if (mods.bigDummies !== prevBig && this.mode === 'playing' && this.map) {
      this.resetDummiesAndBlood();
    }
    this.emitHud();
  }

  private buildBagViewModel(): void {
    const fabric = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.88, metalness: 0.08 });
    const trim = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.72, metalness: 0.25 });
    const accent = new THREE.MeshStandardMaterial({ color: '#e85d04', roughness: 0.52, metalness: 0.15 });
    const metal = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.35, metalness: 0.85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.22), fabric);
    body.castShadow = true;
    this.bagViewModel.add(body);

    const endCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), trim);
    endCapL.rotation.z = Math.PI / 2;
    endCapL.position.x = -0.195;
    const endCapR = endCapL.clone();
    endCapR.position.x = 0.195;
    this.bagViewModel.add(endCapL, endCapR);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.04), trim);
    pocket.position.set(0, -0.02, 0.12);
    this.bagViewModel.add(pocket);

    const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.022), metal);
    zipper.position.set(0, 0.112, 0);
    const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.01), accent);
    pullTab.position.set(0.09, 0.12, 0.018);
    this.bagViewModel.add(zipper, pullTab);

    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.025), accent);
    strapL.position.set(-0.08, 0.145, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.08;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.032), trim);
    handle.position.set(0, 0.18, 0);
    this.bagViewModel.add(strapL, strapR, handle);

    this.bagViewModel.position.set(0.22, -0.28, -0.52);
    this.bagViewModel.rotation.set(0.18, -0.32, 0.08);
  }

  private pushStreamComment(pool: string[]): void {
    const user = STREAM_USERS[Math.floor(Math.random() * STREAM_USERS.length)];
    const text = pool[Math.floor(Math.random() * pool.length)];
    this.streamComments.push({
      id: this.streamNextId++,
      user: user.name,
      color: user.color,
      text,
      badge: user.badge,
    });
    if (this.streamComments.length > 7) {
      this.streamComments.shift();
    }
  }

  public updateLoadout(loadout: WeaponId[]): void {
    this.loadout = loadout.length > 0 ? loadout : ['ak47'];
    if (this.activeSlot >= this.loadout.length) this.activeSlot = 0;
    if (this.mode === 'playing') {
      this.equipCurrentWeapon();
    } else {
      this.rebuildShowcaseCharacter();
    }
  }

  public updateAttachments(map: Record<WeaponId, WeaponAttachments>, inspectWeaponId?: WeaponId): void {
    this.attachmentsMap = map;
    if (this.mode === 'gunsmith' && inspectWeaponId) {
      this.setPreviewWeapon(inspectWeaponId);
    } else if (this.mode === 'playing') {
      this.equipCurrentWeapon();
    }
  }

  public setPreviewWeapon(weaponId: WeaponId): void {
    if (this.weaponPreview) {
      this.showcaseGroup.remove(this.weaponPreview);
      this.weaponPreview = null;
    }
    const att = this.attachmentsMap[weaponId] ?? {
      optic: 'iron',
      muzzle: 'standard',
      underbarrel: 'none',
      magazine: 'standard',
      finish: 'factory',
    };
    const built = buildWeaponModel(weaponId, att);
    const holder = new THREE.Group();
    built.root.scale.setScalar(2.4);
    // Center weapon horizontally around receiver
    const box = new THREE.Box3().setFromObject(built.root);
    const center = box.getCenter(new THREE.Vector3());
    built.root.position.sub(center);
    holder.add(built.root);
    holder.position.set(0, 1.0, 0);
    holder.visible = this.mode === 'gunsmith';
    this.weaponPreview = holder;
    this.showcaseGroup.add(holder);
  }

  private rebuildShowcaseCharacter(): void {
    if (this.characterPreview) {
      this.showcaseGroup.remove(this.characterPreview);
      this.characterPreview = null;
    }
    const char = buildCharacterModel(this.characterConfig);
    // Put primary weapon in character's right hand for main menu swagger
    const wId = this.loadout[0] ?? 'ak47';
    const wAtt = this.attachmentsMap[wId] ?? {
      optic: 'iron',
      muzzle: 'standard',
      underbarrel: 'none',
      magazine: 'standard',
      finish: 'factory',
    };
    const gun = buildWeaponModel(wId, wAtt);
    gun.root.scale.setScalar(0.95);
    gun.root.position.set(0.24, 1.02, 0.25);
    gun.root.rotation.set(0.18, Math.PI - 0.25, -0.15);
    char.add(gun.root);
    char.visible = this.mode !== 'gunsmith';
    this.characterPreview = char;
    this.showcaseGroup.add(char);
  }

  public deploySwat(mapId: MapId): void {
    this.gameMode = 'swat';
    const mapDef = MAP_LOOKUP[mapId];
    this.deployMap(mapId, {
      swatMode: true,
      scenarioId: null,
      title: `SWAT Raid: ${mapDef.name}`,
      objective: 'Neutralize or arrest every armed suspect. Keep civilians safe.',
      suspectCount: Math.max(6, Math.min(10, mapDef.dummyCount)),
      hostageCount: 2,
      flashbangs: 5,
    });
  }

  public deployScenario(scenarioId: ScenarioId): void {
    const sc = SCENARIO_MAP[scenarioId];
    if (!sc) return;
    this.gameMode = 'scenarios';
    this.deployMap(sc.mapId, {
      swatMode: true,
      scenarioId: sc.id,
      title: `${sc.codeName} · ${sc.title}`,
      objective: sc.objective,
      suspectCount: sc.suspectCount,
      hostageCount: sc.hostageCount,
      flashbangs: sc.flashbangs,
    });
  }

  public deployMap(
    mapId: MapId,
    options?: {
      swatMode?: boolean;
      scenarioId?: ScenarioId | null;
      title?: string;
      objective?: string;
      suspectCount?: number;
      hostageCount?: number;
      flashbangs?: number;
    }
  ): void {
    this.clearCurrentMap();
    this.mapId = mapId;
    const mapDef = MAP_LOOKUP[mapId];
    this.audio.setAcousticProfile(mapDef.acousticProfile);
    this.map = buildMap(mapId, this.scene, this.settings.shadowQuality, this.isSoftwareGl);
    this.gore = new GoreSystem(this.scene);

    // Initialize ammo for ALL 20 weapons so anything grabbed from the bag is loaded & ready
    this.ammoState.clear();
    WEAPONS.forEach((def) => {
      const computed = computeWeaponStats(def, this.attachmentsMap[def.id]);
      this.ammoState.set(def.id, { inMag: computed.effectiveMag, reserve: def.reserveAmmo * 3 });
    });

    this.activeSlot = 0;
    this.equippedWeaponId = this.loadout[0] ?? 'ak47';
    this.armed = false; // Spawn holding the closed Tactical Bag!
    this.kills = 0;
    this.headshots = 0;
    this.rangeScore = 0;
    this.playerHp = this.playerMaxHp;
    this.playerHurtFlash = 0;
    this.playerRegenDelay = 0;
    this.isSlowMo = false;
    this.killSlowMoTimer = 0;
    this.bagOpen = false;
    this.lastHitZone = '';

    const isSwat = Boolean(options?.swatMode || this.gameMode === 'swat' || this.gameMode === 'scenarios');
    this.scenarioId = options?.scenarioId ?? null;
    this.scenarioTitle = options?.title ?? (isSwat ? `SWAT Raid: ${mapDef.name}` : '');
    this.scenarioObjective = options?.objective ?? (isSwat ? 'Neutralize or arrest every armed suspect.' : '');
    this.suspectsArrested = 0;
    this.swatScore = 0;
    this.missionElapsed = 0;
    this.breachFlash = 0;
    this.flashbangCount = isSwat ? (options?.flashbangs ?? 4) : 3;
    this.lastCallout = isSwat ? 'Entry team on station. Breach when ready.' : '';
    this.calloutTimer = isSwat ? 3.5 : 0;
    this.missionStatus = isSwat ? 'active' : 'none';
    this.criminalsTotal = 0;
    this.hostagesTotal = 0;

    if (this.mods.livestream) {
      this.streamViewers = 92 + Math.floor(Math.random() * 140);
      this.streamLikes = 180 + Math.floor(Math.random() * 90);
      this.streamElapsed = 0;
      this.streamComments = [];
      this.pushStreamComment(['CHAT HE JUST DROPPED IN!!', 'open the bag bro!!', 'W graphics omg']);
    }

    // Spawn player
    this.playerPos.set(this.map.playerSpawn.x, 1.65, this.map.playerSpawn.z);
    this.yaw = this.map.playerYaw;
    this.pitch = 0;
    this.playerVelY = 0;
    this.isGrounded = true;

    // Spawn map ragdoll dummies (criminals + hostages in SWAT/Scenario mode)
    this.dummies = [];
    const scale = this.mods.bigDummies ? 1.45 : 1;
    const baseSpawns = this.map.dummySpawns;
    const pickSpawn = (idx: number): { pos: THREE.Vector3; yaw: number } => {
      if (baseSpawns.length === 0) return { pos: new THREE.Vector3(0, 0, 0), yaw: 0 };
      if (idx < baseSpawns.length) return baseSpawns[idx];
      const base = baseSpawns[idx % baseSpawns.length];
      const angle = idx * 1.9;
      const offsetPos = new THREE.Vector3(
        THREE.MathUtils.clamp(base.pos.x + Math.cos(angle) * 2.4, this.map!.bounds.minX + 1.4, this.map!.bounds.maxX - 1.4),
        0,
        THREE.MathUtils.clamp(base.pos.z + Math.sin(angle) * 2.4, this.map!.bounds.minZ + 1.4, this.map!.bounds.maxZ - 1.4)
      );
      return { pos: offsetPos, yaw: base.yaw + 0.4 };
    };

    if (isSwat) {
      const suspects = options?.suspectCount ?? Math.max(6, baseSpawns.length - 2);
      const hostages = options?.hostageCount ?? 2;
      this.criminalsTotal = suspects;
      this.hostagesTotal = hostages;
      for (let i = 0; i < suspects; i++) {
        const sp = pickSpawn(i);
        const d = new RagdollDummy(this.nextDummyId++, sp.pos, sp.yaw, i, 'fighter', scale, 'criminal');
        this.dummies.push(d);
        this.scene.add(d.group);
      }
      for (let j = 0; j < hostages; j++) {
        const sp = pickSpawn(suspects + j);
        const d = new RagdollDummy(this.nextDummyId++, sp.pos, sp.yaw, j + 2, 'coward', scale, 'hostage');
        this.dummies.push(d);
        this.scene.add(d.group);
      }
      this.audio.playRadioChirp();
    } else {
      baseSpawns.forEach((sp, i) => {
        const d = new RagdollDummy(this.nextDummyId++, sp.pos, sp.yaw, i, undefined, scale);
        this.dummies.push(d);
        this.scene.add(d.group);
        if (this.mods.swarmMode) {
          const offset = new THREE.Vector3((Math.random() - 0.5) * 3.8, 0, (Math.random() - 0.5) * 3.8);
          const extraPos = sp.pos.clone().add(offset);
          extraPos.x = THREE.MathUtils.clamp(extraPos.x, this.map!.bounds.minX + 1.4, this.map!.bounds.maxX - 1.4);
          extraPos.z = THREE.MathUtils.clamp(extraPos.z, this.map!.bounds.minZ + 1.4, this.map!.bounds.maxZ - 1.4);
          const d2 = new RagdollDummy(this.nextDummyId++, extraPos, sp.yaw + (Math.random() - 0.5), i + 3, undefined, scale);
          this.dummies.push(d2);
          this.scene.add(d2.group);
        }
      });
    }

    this.setMode('playing');
    this.equipCurrentWeapon();
    this.viewModelGroup.visible = false;
    this.bagViewModel.visible = true;
    this.emitHud();
  }

  public throwFlashbang(): void {
    if (this.mode !== 'playing' || this.bagOpen) return;
    if (this.flashbangCount <= 0) {
      this.setCallout('Out of flashbangs.');
      return;
    }
    this.flashbangCount -= 1;
    this.audio.playFlashbang();
    this.breachFlash = 0.72;
    this.shakeAmp = Math.min(0.11, this.shakeAmp + 0.055);
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const blastCenter = this.playerPos.clone().addScaledVector(fwd, 7.5);
    blastCenter.y = 0.6;
    this.spawnSparks(blastCenter, new THREE.Vector3(0, 1, 0), 26);

    let stunned = 0;
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      if (!d.isAlive || d.isSurrendered) continue;
      if (d.worldPos.distanceTo(blastCenter) <= 13.5 || d.worldPos.distanceTo(this.playerPos) <= 11.5) {
        d.flashStun(6.5, this.handleDummySpeak);
        stunned += 1;
      }
    }
    this.setCallout(stunned > 0 ? `Flash out — ${stunned} stunned! Press [E] to arrest.` : 'Flash out — area clear.');
    if (this.mods.livestream) {
      this.pushStreamComment(['FLASH OUT!!', 'MY EYES BRO 😭', 'W tactical breach!!']);
    }
    this.emitHud();
  }

  public shoutCompliance(): void {
    if (this.mode !== 'playing' || this.bagOpen) return;
    this.audio.playRadioChirp();
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    let arrested = 0;
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      if (!d.isAlive || d.isSurrendered || d.role === 'hostage') continue;
      const toDummy = d.worldPos.clone().sub(this.playerPos);
      const dist = toDummy.length();
      if (dist > 14.5) continue;
      const inFront = dist < 4.5 || toDummy.normalize().dot(fwd) > 0.35;
      if (!inFront) continue;
      if (d.shoutCompliance(this.handleDummySpeak)) {
        arrested += 1;
        this.suspectsArrested += 1;
        if (this.isSwatSession()) {
          this.swatScore += 200;
        }
      }
    }
    if (arrested > 0) {
      this.setCallout(`SWAT! Hands up — ${arrested} suspect${arrested > 1 ? 's' : ''} secured.`);
    } else {
      this.setCallout('SWAT! Drop the weapon! (Stun first with [G])');
    }
    this.emitHud();
  }

  private setCallout(msg: string): void {
    this.lastCallout = msg;
    this.calloutTimer = 3.2;
  }

  private isSwatSession(): boolean {
    return this.gameMode === 'swat' || this.gameMode === 'scenarios';
  }

  private clearCurrentMap(): void {
    if (this.map) {
      this.scene.remove(this.map.group);
      this.map.textures.forEach((t) => t.dispose());
      this.map = null;
    }
    this.dummies.forEach((d) => d.dispose(this.scene));
    this.dummies = [];
    this.gore?.dispose();
    this.gore = null;
    this.shells.forEach((s) => this.scene.remove(s.mesh));
    this.shells = [];
    this.tracers.forEach((t) => {
      this.scene.remove(t.line);
      t.line.geometry.dispose();
    });
    this.tracers = [];
    this.bulletHoles.forEach((h) => this.scene.remove(h));
    this.bulletHoles = [];
    this.droppedMags.forEach((m) => this.scene.remove(m.mesh));
    this.droppedMags = [];
    this.explosions.forEach((ex) => {
      this.scene.remove(ex.mesh);
      this.scene.remove(ex.light);
      (ex.mesh.material as THREE.Material).dispose();
    });
    this.explosions = [];
  }

  private getCurrentWeaponId(): WeaponId {
    return this.equippedWeaponId ?? this.loadout[this.activeSlot] ?? this.loadout[0] ?? 'ak47';
  }

  public switchSlot(slotIdx: number): void {
    if (slotIdx < 0 || slotIdx >= this.loadout.length) return;
    const id = this.loadout[slotIdx];
    this.activeSlot = slotIdx;
    this.equipWeaponById(id);
  }

  public equipWeaponById(id: WeaponId): void {
    if (!WEAPON_MAP[id]) return;
    this.equippedWeaponId = id;
    const slotMatch = this.loadout.indexOf(id);
    if (slotMatch !== -1) this.activeSlot = slotMatch;
    this.armed = true;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.pumpAnimTimer = 0;
    this.boltCycleTimer = 0;
    this.equipCurrentWeapon();
    this.viewModelGroup.visible = this.mode === 'playing';
    this.bagViewModel.visible = false;
    this.audio.playMetalClick(undefined, 0.22, 1100);
    if (this.mods.livestream) {
      this.pushStreamComment([`W pull: ${WEAPON_MAP[id].name}!`, `bro grabbed the ${WEAPON_MAP[id].name} 💀`, `LET HIM COOK w/ ${WEAPON_MAP[id].name}`]);
    }
    this.emitHud();
  }

  private equipCurrentWeapon(): void {
    if (this.viewModel) {
      this.viewModelGroup.remove(this.viewModel.root);
      this.viewModel = null;
    }
    const id = this.getCurrentWeaponId();
    const att = this.attachmentsMap[id];
    const def = WEAPON_MAP[id];
    if (!this.ammoState.has(id)) {
      const comp = computeWeaponStats(def, att);
      this.ammoState.set(id, { inMag: comp.effectiveMag, reserve: def.reserveAmmo * 3 });
    }
    this.viewModel = buildWeaponModel(id, att);
    this.viewModelGroup.add(this.viewModel.root);
    this.viewModelGroup.position.set(0.24, -0.22, -0.36);
  }

  public toggleBag(): void {
    if (this.mode !== 'playing') return;
    this.bagOpen = !this.bagOpen;
    this.audio.playBagZip(this.bagOpen);
    if (this.bagOpen) {
      this.firingHeld = false;
      this.isAds = false;
      if (this.mods.livestream) {
        this.pushStreamComment(STREAM_CHAT_BAG);
      }
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud();
  }

  public toggleSlowMo(): void {
    this.isSlowMo = !this.isSlowMo;
    this.audio.playSlowMoToggle(this.isSlowMo);
    this.emitHud();
  }

  public spawnDummyInFront(personality?: DummyPersonality): void {
    if (!this.map) return;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const pos = new THREE.Vector3(this.playerPos.x, 0, this.playerPos.z).addScaledVector(forward, 5.2);
    pos.x = THREE.MathUtils.clamp(pos.x, this.map.bounds.minX + 1.2, this.map.bounds.maxX - 1.2);
    pos.z = THREE.MathUtils.clamp(pos.z, this.map.bounds.minZ + 1.2, this.map.bounds.maxZ - 1.2);
    const scale = this.mods.bigDummies ? 1.45 : 1;
    const d = new RagdollDummy(this.nextDummyId++, pos, this.yaw + Math.PI, this.dummies.length, personality, scale);
    this.dummies.push(d);
    this.scene.add(d.group);
    this.emitHud();
  }

  public resetDummiesAndBlood(): void {
    this.gore?.clearAll();
    this.bulletHoles.forEach((h) => this.scene.remove(h));
    this.bulletHoles = [];
    this.shells.forEach((s) => this.scene.remove(s.mesh));
    this.shells = [];
    if (this.map) {
      if (this.isSwatSession()) {
        if (this.scenarioId) {
          this.deployScenario(this.scenarioId);
        } else {
          this.deploySwat(this.mapId);
        }
        return;
      }
      this.dummies.forEach((d) => d.dispose(this.scene));
      this.dummies = [];
      const scale = this.mods.bigDummies ? 1.45 : 1;
      this.map.dummySpawns.forEach((sp, i) => {
        const d = new RagdollDummy(this.nextDummyId++, sp.pos, sp.yaw, i, undefined, scale);
        this.dummies.push(d);
        this.scene.add(d.group);
        if (this.mods.swarmMode) {
          const offset = new THREE.Vector3((Math.random() - 0.5) * 3.8, 0, (Math.random() - 0.5) * 3.8);
          const extraPos = sp.pos.clone().add(offset);
          extraPos.x = THREE.MathUtils.clamp(extraPos.x, this.map!.bounds.minX + 1.4, this.map!.bounds.maxX - 1.4);
          extraPos.z = THREE.MathUtils.clamp(extraPos.z, this.map!.bounds.minZ + 1.4, this.map!.bounds.maxZ - 1.4);
          const d2 = new RagdollDummy(this.nextDummyId++, extraPos, sp.yaw + (Math.random() - 0.5), i + 3, undefined, scale);
          this.dummies.push(d2);
          this.scene.add(d2.group);
        }
      });
    }
    this.kills = 0;
    this.headshots = 0;
    this.rangeScore = 0;
    this.emitHud();
  }

  public restockAmmo(): void {
    WEAPONS.forEach((def) => {
      const comp = computeWeaponStats(def, this.attachmentsMap[def.id]);
      this.ammoState.set(def.id, { inMag: comp.effectiveMag, reserve: def.reserveAmmo * 3 });
    });
    this.isReloading = false;
    this.audio.playReloadStage('magIn', 'rifle');
    this.emitHud();
  }

  // Mobile touch input bridge
  public setTouchMove(x: number, y: number): void {
    this.touchMoveVec.x = x;
    this.touchMoveVec.y = y;
  }

  public addTouchLook(dx: number, dy: number): void {
    this.touchLookDelta.x += dx;
    this.touchLookDelta.y += dy;
  }

  public setTouchFire(held: boolean): void {
    this.audio.unlock();
    this.firingHeld = held;
    if (held) this.tryFire();
  }

  public setTouchAds(active: boolean): void {
    this.isAds = active;
  }

  public triggerReload(): void {
    this.startReload();
  }

  private startReload(): void {
    if (this.isReloading || this.bagOpen || this.mode !== 'playing') return;
    const id = this.getCurrentWeaponId();
    const def = WEAPON_MAP[id];
    const att = this.attachmentsMap[id];
    const comp = computeWeaponStats(def, att);
    const ammo = this.ammoState.get(id);
    if (!ammo || ammo.inMag >= comp.effectiveMag || ammo.reserve <= 0) return;

    this.isReloading = true;
    this.reloadTimer = 0;
    this.reloadDuration = comp.effectiveReload;
    this.reloadStagesTriggered.clear();
    this.isAds = false;
    this.emitHud();
  }

  private tryFire(): void {
    if (this.mode !== 'playing' || this.bagOpen || this.isReloading || this.fireCooldown > 0) return;
    if (!this.armed) {
      this.firingHeld = false;
      this.toggleBag();
      return;
    }
    const id = this.getCurrentWeaponId();
    const def = WEAPON_MAP[id];
    const att = this.attachmentsMap[id];
    const comp = computeWeaponStats(def, att);
    const ammo = this.ammoState.get(id);
    if (!ammo) return;

    if (!this.mods.infiniteAmmo && ammo.inMag <= 0) {
      this.audio.playDryFire();
      this.fireCooldown = 0.25;
      this.startReload();
      return;
    }

    if (!this.mods.infiniteAmmo) {
      ammo.inMag -= 1;
    }
    const effectiveSlowMo = this.isSlowMo || this.killSlowMoTimer > 0;
    const timeScale = effectiveSlowMo ? this.settings.slowMoStrength : 1;
    const baseCooldown = 60 / def.fireRate;
    this.fireCooldown = this.mods.rapidFire ? baseCooldown * 0.5 : baseCooldown;

    if (def.id === 'minigun') {
      this.minigunSpinVel = 26;
    }
    if (def.id === 'rpg7') {
      this.audio.playExplosion(0.55, timeScale);
    } else {
      this.audio.playGunshot(def.category, comp.isSuppressed, def.id, timeScale);
    }

    // Notify nearby AI dummies of gunfire (suppressed shots have much shorter hearing range!)
    for (let i = 0; i < this.dummies.length; i++) {
      this.dummies[i].onHearGunshot(this.playerPos, !comp.isSuppressed, this.handleDummySpeak);
    }

    // Muzzle flash & recoil kick
    this.recoilKick = Math.min(0.16, this.recoilKick + (def.category === 'shotgun' || def.category === 'heavy' ? 0.11 : def.category === 'sniper' ? 0.12 : 0.036));
    const yawKick = (Math.random() - 0.5) * comp.effectiveRecoilYaw * 2;
    this.pitch = THREE.MathUtils.clamp(this.pitch + comp.effectiveRecoilPitch * (this.isAds ? 0.72 : 1), -1.42, 1.42);
    this.yaw += yawKick * (this.isAds ? 0.65 : 1);
    this.recoilRecoverPitch += comp.effectiveRecoilPitch * 0.45;
    this.shakeAmp = Math.min(0.08, this.shakeAmp + (def.category === 'shotgun' || def.category === 'sniper' || def.category === 'heavy' ? 0.038 : 0.012));

    if (def.id === 'm870' || def.id === 'spas12') this.pumpAnimTimer = 0.42;
    if (def.id === 'awp') this.boltCycleTimer = 0.72;

    if (this.viewModel && !comp.isSuppressed) {
      this.muzzleFlashMesh.position.copy(this.viewModel.muzzlePoint.position);
      this.muzzleFlashMesh.visible = true;
      this.muzzleFlashMesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const s = def.category === 'shotgun' || def.category === 'sniper' || def.category === 'heavy' ? 2.0 : 1.22;
      this.muzzleFlashMesh.scale.setScalar(s);
      this.muzzleLight.position.copy(this.viewModel.muzzlePoint.position);
      this.muzzleLight.intensity = 7.4;
      this.muzzleFlashTimer = 0.055;
    }

    if (this.settings.shellCasings && this.viewModel && def.id !== 'rpg7') {
      this.spawnShellCasing(this.viewModel.ejectPoint);
    }

    // Ballistic raycast per pellet
    const muzzleWorld = new THREE.Vector3();
    if (this.viewModel) {
      this.viewModel.muzzlePoint.getWorldPosition(muzzleWorld);
    } else {
      muzzleWorld.copy(this.camera.position);
    }

    const dummyHitMeshes: THREE.Object3D[] = [];
    this.dummies.forEach((d) => dummyHitMeshes.push(...d.hitMeshes));
    const worldMeshes: THREE.Object3D[] = this.map ? this.map.shootableMeshes : [];
    const allTargets = [...dummyHitMeshes, ...worldMeshes];

    let bestMarker: HudTelemetry['hitMarker'] = 'none';
    const spread = this.isAds ? comp.effectiveAdsSpread : comp.effectiveSpread;
    const effectiveGore = this.mods.megaGore ? 'extreme' : this.settings.goreLevel;
    const knockbackMult = this.mods.superKnockback ? 3.5 : 1;

    for (let p = 0; p < def.pellets; p++) {
      const ndcX = (Math.random() - 0.5) * spread * 2;
      const ndcY = (Math.random() - 0.5) * spread * 2;
      this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
      this.raycaster.far = def.range;

      const hits = this.raycaster.intersectObjects(allTargets, false);
      const endPoint = new THREE.Vector3();
      if (hits.length > 0) {
        const hit = hits[0];
        endPoint.copy(hit.point);
        const isExplosive = Boolean(def.explosive || this.mods.explosiveRounds);

        if (isExplosive) {
          const radius = def.blastRadius ?? 4.6;
          const blastMarker = this.triggerExplosion(
            hit.point,
            radius,
            Math.max(120, comp.effectiveDamage * 1.4),
            def.id === 'rpg7' ? 1.15 : 0.72,
            effectiveGore,
            knockbackMult
          );
          if (blastMarker === 'headshot' || bestMarker === 'none') {
            bestMarker = blastMarker;
          } else if (blastMarker === 'kill') {
            bestMarker = 'kill';
          }
          if (p < 4) this.spawnTracer(muzzleWorld, endPoint);
          continue;
        }

        const dummy = hit.object.userData?.dummy as RagdollDummy | undefined;
        const steel = hit.object.userData?.steelTarget as BuiltMap['steelTargets'][number] | undefined;

        if (dummy) {
          const zone = (hit.object.userData.zone as BodyZone) || 'chest';
          const rayDir = this.raycaster.ray.direction.clone();
          const allowDismember =
            this.mods.megaGore ||
            (this.settings.dismemberment &&
              (Math.random() < def.dismemberChance || def.category === 'shotgun' || def.category === 'sniper' || def.category === 'heavy'));
          const result = dummy.applyHit(
            zone,
            hit.point,
            rayDir,
            comp.effectiveDamage,
            def.knockback * knockbackMult,
            allowDismember,
            effectiveGore,
            hit.object as THREE.Mesh,
            this.handleDummySpeak
          );

          this.gore?.spawnImpactBlood(
            hit.point,
            rayDir,
            effectiveGore,
            zone === 'head' || this.mods.megaGore,
            dummy,
            result.killed || zone === 'chest' || this.mods.megaGore
          );

          if (result.dismembered && result.detachedMesh && result.detachedPos) {
            this.audio.playBoneCrunch();
            this.gore?.addGib(result.detachedMesh, result.detachedPos, rayDir, (6.2 + Math.random() * 3.5) * (this.mods.superKnockback ? 1.7 : 1));
          }

          if (this.settings.bloodDecals && effectiveGore !== 'off') {
            this.raycaster.set(hit.point, rayDir);
            this.raycaster.far = 4.2;
            const behind = this.raycaster.intersectObjects(worldMeshes, false);
            if (behind.length > 0 && behind[0].face) {
              const normal = behind[0].face.normal.clone().transformDirection(behind[0].object.matrixWorld);
              this.gore?.spawnWallDecal(behind[0].point, normal, (this.mods.megaGore ? 0.9 : 0.55) + Math.random() * 0.65);
            }
          }

          this.audio.playFleshImpact(zone === 'head', def.category === 'shotgun' || def.category === 'sniper' || def.category === 'heavy');
          this.lastHitZone = zone.toUpperCase();
          if (zone === 'head') {
            if (result.killed) {
              this.headshots += 1;
              if (this.mods.killSlowMo) this.killSlowMoTimer = 0.62;
              if (this.mods.livestream) {
                this.streamViewers += 12 + Math.floor(Math.random() * 24);
                this.streamLikes += 18 + Math.floor(Math.random() * 32);
                this.pushStreamComment(STREAM_CHAT_HEADSHOT);
              }
            }
            bestMarker = 'headshot';
          } else if (result.killed) {
            bestMarker = bestMarker === 'headshot' ? 'headshot' : 'kill';
            if (this.mods.livestream) {
              this.streamViewers += 6 + Math.floor(Math.random() * 14);
              this.streamLikes += 9 + Math.floor(Math.random() * 16);
              this.pushStreamComment(STREAM_CHAT_KILL);
            }
          } else if (bestMarker === 'none') {
            bestMarker = 'hit';
          }
          if (result.killed) {
            this.kills += 1;
            if (this.isSwatSession()) {
              if (dummy.role === 'hostage') {
                this.swatScore -= 250;
                this.setCallout('WARNING: Civilian down! (-250)');
              } else if (dummy.role === 'criminal') {
                this.swatScore += zone === 'head' ? 150 : 100;
              }
            }
          }
        } else if (steel) {
          steel.hitTimer = 0.65;
          this.rangeScore += steel.points;
          this.audio.playSteelPing();
          this.spawnSparks(hit.point, hit.face?.normal ?? new THREE.Vector3(0, 1, 0), 10);
          if (bestMarker === 'none') bestMarker = 'steel';
        } else {
          this.audio.playWallImpact();
          const n = hit.face?.normal
            ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
            : new THREE.Vector3(0, 1, 0);
          this.spawnSparks(hit.point, n, 6);
          this.spawnBulletHole(hit.point, n);
        }
      } else {
        this.raycaster.ray.at(Math.min(75, def.range), endPoint);
      }

      if (p < 4) this.spawnTracer(muzzleWorld, endPoint);
    }

    if (bestMarker !== 'none') {
      this.hitMarker = bestMarker;
      this.hitMarkerTimer = 0.16;
    }

    this.emitHud();
  }

  private triggerExplosion(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    visualScale: number,
    goreLevel: GameSettings['goreLevel'],
    knockbackMult: number
  ): HudTelemetry['hitMarker'] {
    const timeScale = this.isSlowMo || this.killSlowMoTimer > 0 ? this.settings.slowMoStrength : 1;
    this.audio.playExplosion(visualScale, timeScale);
    this.shakeAmp = Math.min(0.11, this.shakeAmp + 0.055 * visualScale);

    // Expanding glowing fireball sphere + point light flash
    const mat = new THREE.MeshBasicMaterial({
      color: '#ff922b',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.explosionGeo, mat);
    mesh.position.copy(center);
    mesh.scale.setScalar(0.35);
    this.scene.add(mesh);

    const light = new THREE.PointLight(0xff7b00, 14 * visualScale, radius * 4.5);
    light.position.copy(center).add(new THREE.Vector3(0, 0.5, 0));
    this.scene.add(light);

    this.explosions.push({
      mesh,
      light,
      age: 0,
      maxAge: 0.42,
      maxScale: radius * 0.95,
    });

    this.spawnSparks(center, new THREE.Vector3(0, 1, 0), 22);

    let killedAny = false;
    let hitAny = false;
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      const chestPos = d.worldPos.clone().add(new THREE.Vector3(0, 1.0, 0));
      const dist = chestPos.distanceTo(center);
      if (dist > radius * 1.45) continue;
      hitAny = true;
      const falloff = Math.max(0.22, 1 - dist / (radius * 1.6));
      const blastDir = chestPos.sub(center).normalize();
      blastDir.y = Math.max(0.38, blastDir.y + 0.45);
      blastDir.normalize();
      const hitMesh = d.hitMeshes[0] as THREE.Mesh | undefined;
      if (!hitMesh) continue;
      const res = d.applyHit(
        'chest',
        d.worldPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
        blastDir,
        damage * falloff,
        24 * falloff * knockbackMult,
        this.settings.dismemberment || this.mods.megaGore,
        goreLevel,
        hitMesh,
        this.handleDummySpeak
      );
      this.gore?.spawnImpactBlood(d.worldPos.clone().add(new THREE.Vector3(0, 1.0, 0)), blastDir, goreLevel, true, d, true);
      if (res.dismembered && res.detachedMesh && res.detachedPos) {
        this.audio.playBoneCrunch();
        this.gore?.addGib(res.detachedMesh, res.detachedPos, blastDir, 10 + Math.random() * 5);
      }
      if (res.killed) {
        this.kills += 1;
        killedAny = true;
        if (this.isSwatSession()) {
          if (d.role === 'hostage') {
            this.swatScore -= 250;
            this.setCallout('WARNING: Civilian down! (-250)');
          } else if (d.role === 'criminal') {
            this.swatScore += 100;
          }
        }
      }
    }

    if (killedAny && this.mods.killSlowMo) {
      this.killSlowMoTimer = 0.65;
    }
    if (this.mods.livestream && (visualScale >= 1 || killedAny)) {
      this.streamViewers += 18 + Math.floor(Math.random() * 35);
      this.streamLikes += 24 + Math.floor(Math.random() * 48);
      this.pushStreamComment(STREAM_CHAT_EXPLOSION);
    }

    return killedAny ? 'kill' : hitAny ? 'hit' : 'none';
  }

  private spawnShellCasing(ejectPoint: THREE.Object3D): void {
    const pos = ejectPoint.getWorldPosition(new THREE.Vector3());
    const mesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    mesh.position.copy(pos);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    this.scene.add(mesh);

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const vel = right.multiplyScalar(2.4 + Math.random() * 1.4).addScaledVector(up, 1.8 + Math.random() * 0.9);
    this.shells.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(Math.random() * 20, Math.random() * 20, Math.random() * 20),
      life: 5,
      bounced: false,
    });
    if (this.shells.length > 55) {
      const old = this.shells.shift()!;
      this.scene.remove(old.mesh);
    }
  }

  private spawnDroppedMag(): void {
    if (!this.viewModel) return;
    const pos = this.viewModel.magGroup.getWorldPosition(new THREE.Vector3());
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.07), new THREE.MeshStandardMaterial({ color: '#1f232b', roughness: 0.65, metalness: 0.45 }));
    mesh.position.copy(pos);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.droppedMags.push({
      mesh,
      vel: fwd.multiplyScalar(0.6).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, -0.5, 0)),
      angVel: new THREE.Vector3(4, 2, 5),
      life: 14,
    });
    if (this.droppedMags.length > 10) {
      const old = this.droppedMags.shift()!;
      this.scene.remove(old.mesh);
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3): void {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({ color: '#ffe5a3', transparent: true, opacity: 0.72 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.055 });
  }

  private spawnSparks(point: THREE.Vector3, normal: THREE.Vector3, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 120) this.sparks.shift();
      const vel = normal.clone().multiplyScalar(2 + Math.random() * 4);
      vel.x += (Math.random() - 0.5) * 4;
      vel.y += Math.random() * 3.5;
      vel.z += (Math.random() - 0.5) * 4;
      this.sparks.push({ pos: point.clone(), vel, life: 0.25 + Math.random() * 0.2 });
    }
  }

  private spawnBulletHole(point: THREE.Vector3, normal: THREE.Vector3): void {
    if (this.bulletHoles.length > 140) {
      const old = this.bulletHoles.shift()!;
      this.scene.remove(old);
    }
    const h = new THREE.Mesh(this.holeGeo, this.holeMat);
    h.position.copy(point).addScaledVector(normal, 0.012);
    h.lookAt(h.position.clone().add(normal));
    this.scene.add(h);
    this.bulletHoles.push(h);
  }

  // --- Main loop ---

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Smooth FPS counter
    this.fpsSamples.push(1 / rawDt);
    if (this.fpsSamples.length > 20) this.fpsSamples.shift();
    this.currentFps = Math.round(this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length);

    if (this.mode === 'playing') {
      this.updateGameplay(rawDt);
    } else {
      this.updateShowcase(rawDt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private updateShowcase(dt: number): void {
    if (!this.isDraggingShowcase) {
      this.showcaseTurntableAngle += dt * (this.mode === 'gunsmith' ? 0.28 : 0.22);
    }
    this.showcaseGroup.rotation.y = THREE.MathUtils.damp(this.showcaseGroup.rotation.y, this.showcaseTurntableAngle, 6, dt);

    if (this.mode === 'gunsmith') {
      this.camera.position.set(0, 1.0 + this.showcasePitch * 0.9, 2.25);
      this.camera.lookAt(0, 1.0, 0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 40, 8, dt);
      this.camera.updateProjectionMatrix();
    } else if (this.mode === 'character') {
      this.camera.position.set(0.35, 1.25 + this.showcasePitch * 1.1, 3.35);
      this.camera.lookAt(0.35, 0.95, 0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 44, 8, dt);
      this.camera.updateProjectionMatrix();
    } else {
      // Menu / loadout / maps: shift operator subtly right so left menu stays completely legible
      this.camera.position.set(-0.95, 1.38, 4.15);
      this.camera.lookAt(-0.4, 1.02, 0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 42, 8, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateGameplay(rawDt: number): void {
    if (this.killSlowMoTimer > 0) {
      this.killSlowMoTimer = Math.max(0, this.killSlowMoTimer - rawDt);
    }
    const effectiveSlowMo = this.isSlowMo || this.killSlowMoTimer > 0;
    const timeScale = effectiveSlowMo ? this.settings.slowMoStrength : 1;
    const simDt = rawDt * timeScale;
    const gravityScale = this.mods.lowGravity ? 0.28 : 1;

    // Live Stream ticker
    if (this.mods.livestream && !this.bagOpen) {
      this.streamElapsed += rawDt;
      this.streamCommentTimer -= rawDt;
      if (this.streamCommentTimer <= 0) {
        this.streamCommentTimer = 2.6 + Math.random() * 2.2;
        this.streamViewers = Math.max(18, this.streamViewers + Math.floor((Math.random() - 0.35) * 9));
        if (Math.random() < 0.65) this.streamLikes += Math.floor(1 + Math.random() * 5);
        this.pushStreamComment(STREAM_CHAT_IDLE);
      }
    }

    // Apply touch look deltas
    if (this.touchLookDelta.x !== 0 || this.touchLookDelta.y !== 0) {
      const sens = 0.004 * this.settings.mouseSensitivity;
      this.yaw -= this.touchLookDelta.x * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - this.touchLookDelta.y * sens, -1.42, 1.42);
      this.touchLookDelta.x = 0;
      this.touchLookDelta.y = 0;
    }

    // Player movement
    if (!this.bagOpen) {
      let fwd = 0;
      let right = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;
      fwd += this.touchMoveVec.y;
      right += this.touchMoveVec.x;

      const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && !this.isAds && !this.isCrouching;
      const moveSpeed = this.isCrouching ? 3.4 : sprinting ? 8.2 : this.isAds ? 3.6 : 5.6;

      _vec.set(right, 0, -fwd);
      if (_vec.lengthSq() > 1) _vec.normalize();
      _vec.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      const moveDist = _vec.length() * moveSpeed * rawDt;
      const nextX = this.playerPos.x + _vec.x * moveSpeed * rawDt;
      const nextZ = this.playerPos.z + _vec.z * moveSpeed * rawDt;
      if (this.map) {
        const clampedX = THREE.MathUtils.clamp(nextX, this.map.bounds.minX + 0.55, this.map.bounds.maxX - 0.55);
        const clampedZ = THREE.MathUtils.clamp(nextZ, this.map.bounds.minZ + 0.55, this.map.bounds.maxZ - 0.55);
        if (!this.collidesPlayer(clampedX, this.playerPos.z)) this.playerPos.x = clampedX;
        if (!this.collidesPlayer(this.playerPos.x, clampedZ)) this.playerPos.z = clampedZ;
      }

      // Bob & footsteps
      if (this.isGrounded && moveDist > 0.002) {
        this.bobTimer += rawDt * (sprinting ? 12 : 8.5);
        this.footstepAccum += moveDist;
        if (this.footstepAccum > (sprinting ? 2.5 : 2.1)) {
          this.footstepAccum = 0;
          this.audio.playFootstep(MAP_LOOKUP[this.mapId].surfaceType);
        }
      } else {
        this.bobTimer = THREE.MathUtils.damp(this.bobTimer, 0, 5, rawDt);
      }

      // Gravity & jump
      const targetEyeY = this.isCrouching ? 1.1 : 1.65;
      if (!this.isGrounded) {
        this.playerVelY -= 16.5 * gravityScale * rawDt;
        this.playerPos.y += this.playerVelY * rawDt;
        if (this.playerPos.y <= targetEyeY) {
          this.playerPos.y = targetEyeY;
          this.playerVelY = 0;
          this.isGrounded = true;
        }
      } else {
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetEyeY, 12, rawDt);
      }
    }

    // Subtle recoil recovery
    if (this.recoilRecoverPitch > 0.0001) {
      const rec = Math.min(this.recoilRecoverPitch, rawDt * 0.09);
      this.pitch = THREE.MathUtils.clamp(this.pitch - rec * 0.35, -1.42, 1.42);
      this.recoilRecoverPitch -= rec;
    }

    // Camera position + subtle screen shake
    this.shakeAmp = THREE.MathUtils.damp(this.shakeAmp, 0, 14, rawDt);
    const sx = (Math.random() - 0.5) * this.shakeAmp;
    const sy = (Math.random() - 0.5) * this.shakeAmp;
    this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + Math.sin(this.bobTimer) * 0.03 + sy, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = this.settings.bodyCamOverlay && this.characterConfig.bodyCamEnabled ? Math.sin(this.bobTimer * 0.5) * 0.015 : 0;

    // Weapon fire & reload updates
    const id = this.getCurrentWeaponId();
    const def = WEAPON_MAP[id];
    const att = this.attachmentsMap[id];
    const comp = computeWeaponStats(def, att);

    if (this.fireCooldown > 0) this.fireCooldown -= rawDt;
    if (this.armed && this.firingHeld && def.automatic && !this.bagOpen && !this.isReloading && this.fireCooldown <= 0) {
      this.tryFire();
    }

    // Reload choreography
    if (this.isReloading) {
      this.reloadTimer += rawDt;
      const t = Math.min(1, this.reloadTimer / this.reloadDuration);
      if (t >= 0.12 && !this.reloadStagesTriggered.has('magOut')) {
        this.reloadStagesTriggered.add('magOut');
        this.audio.playReloadStage('magOut', def.category);
        this.spawnDroppedMag();
      }
      if (t >= 0.55 && !this.reloadStagesTriggered.has('magIn')) {
        this.reloadStagesTriggered.add('magIn');
        this.audio.playReloadStage('magIn', def.category);
      }
      if (t >= 0.78 && !this.reloadStagesTriggered.has('boltBack')) {
        this.reloadStagesTriggered.add('boltBack');
        this.audio.playReloadStage('boltBack', def.category);
      }
      if (t >= 0.9 && !this.reloadStagesTriggered.has('boltForward')) {
        this.reloadStagesTriggered.add('boltForward');
        this.audio.playReloadStage('boltForward', def.category);
      }
      if (t >= 1) {
        const ammo = this.ammoState.get(id)!;
        const needed = comp.effectiveMag - ammo.inMag;
        const load = Math.min(needed, ammo.reserve);
        ammo.inMag += load;
        ammo.reserve -= load;
        this.isReloading = false;
        this.emitHud();
      }
    }

    // Shotgun pump / sniper bolt feedback
    if (this.pumpAnimTimer > 0) {
      const prev = this.pumpAnimTimer;
      this.pumpAnimTimer = Math.max(0, this.pumpAnimTimer - rawDt);
      if (prev > 0.34 && this.pumpAnimTimer <= 0.34) {
        this.audio.playReloadStage('pump', def.category);
      }
    }
    if (this.boltCycleTimer > 0) {
      const prev = this.boltCycleTimer;
      this.boltCycleTimer = Math.max(0, this.boltCycleTimer - rawDt);
      if (prev > 0.52 && this.boltCycleTimer <= 0.52) {
        this.audio.playReloadStage('boltBack', def.category);
      }
      if (prev > 0.25 && this.boltCycleTimer <= 0.25) {
        this.audio.playReloadStage('boltForward', def.category);
      }
    }

    // Smooth ADS FOV & viewmodel pose
    const bodyCamActive = this.settings.bodyCamOverlay && this.characterConfig.bodyCamEnabled;
    const baseFov = bodyCamActive ? Math.min(108, this.settings.fov + 18) : this.settings.fov;
    this.adsBlend = THREE.MathUtils.damp(this.adsBlend, this.isAds && !this.isReloading ? 1 : 0, comp.effectiveAdsSpeed, rawDt);
    const targetFov = THREE.MathUtils.lerp(baseFov, comp.effectiveAdsFov, this.adsBlend);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Show closed Tactical Bag bob when unarmed; hide gun viewmodel
    this.viewModelGroup.visible = this.armed;
    this.bagViewModel.visible = !this.armed;
    if (!this.armed) {
      const bobX = Math.cos(this.bobTimer) * 0.014;
      const bobY = Math.abs(Math.sin(this.bobTimer)) * 0.018;
      this.bagViewModel.position.set(0.22 + bobX, -0.28 - bobY, -0.52);
      this.laserLine.visible = false;
      this.laserDot.visible = false;
    }

    // Minigun rotary barrel spin
    if (this.minigunSpinVel > 0.05) {
      this.minigunSpinVel = THREE.MathUtils.damp(this.minigunSpinVel, this.firingHeld && def.id === 'minigun' ? 26 : 0, 5, rawDt);
      if (this.viewModel && def.id === 'minigun') {
        this.viewModel.boltGroup.rotation.z += this.minigunSpinVel * rawDt;
      }
    }

    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 14, rawDt);
    if (this.armed && this.viewModel) {
      const hipPos = { x: 0.24, y: -0.22, z: -0.36 };
      const adsPos = {
        x: 0,
        y: -this.viewModel.opticEyeOffset.y + 0.002,
        z: def.category === 'pistol' ? -0.32 : -0.22,
      };
      const bobX = Math.cos(this.bobTimer) * 0.008 * (1 - this.adsBlend * 0.85);
      const bobY = Math.abs(Math.sin(this.bobTimer)) * 0.01 * (1 - this.adsBlend * 0.85);
      this.viewModelGroup.position.set(
        THREE.MathUtils.lerp(hipPos.x, adsPos.x, this.adsBlend) + bobX,
        THREE.MathUtils.lerp(hipPos.y, adsPos.y, this.adsBlend) - bobY,
        THREE.MathUtils.lerp(hipPos.z, adsPos.z, this.adsBlend) + this.recoilKick
      );

      // Multi-stage reload viewmodel animation (tilt + mag drop + bolt rack)
      let rx = this.recoilKick * 1.4;
      let ry = 0;
      let rz = 0;
      if (this.isReloading) {
        const t = Math.min(1, this.reloadTimer / this.reloadDuration);
        const tilt = Math.sin(t * Math.PI);
        rx -= tilt * 0.35;
        rz += tilt * 0.42;
        ry += tilt * 0.14;
        if (t < 0.52) {
          const drop = Math.min(1, t / 0.26);
          this.viewModel.magGroup.position.y = -0.055 - drop * 0.45;
          this.viewModel.magGroup.visible = t < 0.38;
        } else {
          const ins = Math.max(0, 1 - (t - 0.52) / 0.22);
          this.viewModel.magGroup.visible = true;
          this.viewModel.magGroup.position.y = -0.055 - ins * 0.38;
        }
        if (t > 0.72 && t < 0.96) {
          const boltPhase = Math.sin(((t - 0.72) / 0.24) * Math.PI);
          this.viewModel.boltGroup.position.z = boltPhase * 0.085;
        } else {
          this.viewModel.boltGroup.position.z = 0;
        }
      } else {
        this.viewModel.magGroup.visible = true;
        this.viewModel.magGroup.position.y = -0.055;
        if (def.id !== 'minigun') {
          this.viewModel.boltGroup.position.z = this.boltCycleTimer > 0
            ? Math.sin((1 - this.boltCycleTimer / 0.72) * Math.PI) * 0.09
            : this.recoilKick * 0.65;
        }
      }
      if (this.viewModel.pumpGroup) {
        const pPhase = this.pumpAnimTimer > 0 ? Math.sin((1 - this.pumpAnimTimer / 0.48) * Math.PI) : 0;
        this.viewModel.pumpGroup.position.z = -0.34 + pPhase * 0.13;
      }
      this.viewModelGroup.rotation.set(rx, ry, rz);

      // Update tactical laser sight beam
      if (comp.hasLaser && this.viewModel.laserDotOrigin && !this.bagOpen) {
        const origin = this.viewModel.laserDotOrigin.getWorldPosition(_vec);
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        this.raycaster.far = 48;
        const targets = [...(this.map?.shootableMeshes ?? [])];
        this.dummies.forEach((d) => targets.push(...d.hitMeshes));
        const hit = this.raycaster.intersectObjects(targets, false)[0];
        const end = hit ? hit.point : this.raycaster.ray.at(48, _dir);
        const posArr = this.laserLine.geometry.attributes.position as THREE.BufferAttribute;
        posArr.setXYZ(0, origin.x, origin.y, origin.z);
        posArr.setXYZ(1, end.x, end.y, end.z);
        posArr.needsUpdate = true;
        this.laserLine.visible = true;
        this.laserDot.visible = Boolean(hit);
        if (hit) this.laserDot.position.copy(end);
      } else {
        this.laserLine.visible = false;
        this.laserDot.visible = false;
      }
    }

    // Muzzle flash timer
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= rawDt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashMesh.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    // Hit marker fade
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= rawDt;
      if (this.hitMarkerTimer <= 0) {
        this.hitMarker = 'none';
      }
    }

    // Update steel reactive targets on Firing Range
    if (this.map) {
      const nowSec = performance.now() / 1000;
      this.map.steelTargets.forEach((t) => {
        if (t.moveAmp > 0) {
          t.pivot.position.x = t.baseX + Math.sin(nowSec * t.moveSpeed * timeScale + t.phase) * t.moveAmp;
        }
        if (t.hitTimer > 0) {
          t.hitTimer = Math.max(0, t.hitTimer - simDt);
          t.pivot.rotation.x = -Math.sin(t.hitTimer * Math.PI * 1.5) * 0.65;
        } else {
          t.pivot.rotation.x = THREE.MathUtils.damp(t.pivot.rotation.x, 0, 8, simDt);
        }
      });
    }

    // Player HP regen & hurt vignette fade
    if (this.playerHurtFlash > 0) {
      this.playerHurtFlash = Math.max(0, this.playerHurtFlash - rawDt * 1.9);
    }
    if (this.breachFlash > 0) {
      this.breachFlash = Math.max(0, this.breachFlash - rawDt * 1.4);
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - rawDt);
      if (this.calloutTimer === 0) this.lastCallout = '';
    }
    if (this.isSwatSession() && this.missionStatus === 'active' && !this.bagOpen) {
      this.missionElapsed += rawDt;
      const rem = this.dummies.filter((d) => d.role === 'criminal' && d.isAlive && !d.isSurrendered).length;
      if (rem === 0 && this.criminalsTotal > 0) {
        this.missionStatus = 'victory';
        this.audio.playRadioChirp();
        this.setCallout('All threats secured. Area is clear.');
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock?.();
        }
      }
    }
    if (this.playerRegenDelay > 0) {
      this.playerRegenDelay = Math.max(0, this.playerRegenDelay - rawDt);
    } else if (this.playerHp < this.playerMaxHp) {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + rawDt * 14);
    }

    // Center raycast so dummies can tell when player aims a threat directly at them
    let aimedDummyId: number | null = null;
    if (!this.bagOpen && this.dummies.length > 0 && this.settings.dummyBehavior !== 'static') {
      const dummyMeshes: THREE.Object3D[] = [];
      for (let i = 0; i < this.dummies.length; i++) {
        if (this.dummies[i].isAlive) dummyMeshes.push(...this.dummies[i].hitMeshes);
      }
      if (dummyMeshes.length > 0) {
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        this.raycaster.far = 28;
        const aimHit = this.raycaster.intersectObjects(dummyMeshes, false)[0];
        if (aimHit?.object.userData?.dummy) {
          aimedDummyId = (aimHit.object.userData.dummy as RagdollDummy).id;
        }
      }
    }

    // Update AI brains & step articulated ragdolls + gore
    const colliders = this.map?.colliders ?? [];
    const bounds = this.map?.bounds ?? { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };
    const aiCtx = {
      playerPos: this.playerPos,
      playerYaw: this.yaw,
      playerAimingAtDummyId: aimedDummyId,
      colliders,
      bounds,
      allDummies: this.dummies,
      behaviorMode: this.settings.dummyBehavior,
      onDummySpeak: this.handleDummySpeak,
      onDummyAttackPlayer: this.handleDummyAttackPlayer,
    };
    const effectiveGore = this.mods.megaGore ? 'extreme' : this.settings.goreLevel;
    for (let i = 0; i < this.dummies.length; i++) {
      this.dummies[i].updateAI(simDt, aiCtx);
      this.dummies[i].step(simDt, colliders, 0, gravityScale);
    }
    this.gore?.update(simDt, this.settings.bloodDecals, this.dummies, effectiveGore, gravityScale);

    // Update shell casings
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= simDt;
      s.vel.y -= 14 * gravityScale * simDt;
      s.mesh.position.addScaledVector(s.vel, simDt);
      s.mesh.rotation.x += s.angVel.x * simDt;
      s.mesh.rotation.y += s.angVel.y * simDt;
      if (s.mesh.position.y < 0.015) {
        s.mesh.position.y = 0.015;
        if (!s.bounced) {
          s.bounced = true;
          this.audio.playShellBounce();
        }
        s.vel.y *= -0.35;
        s.vel.x *= 0.6;
        s.vel.z *= 0.6;
        s.angVel.multiplyScalar(0.5);
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }

    // Dropped magazines
    for (let i = this.droppedMags.length - 1; i >= 0; i--) {
      const m = this.droppedMags[i];
      m.life -= simDt;
      m.vel.y -= 16 * gravityScale * simDt;
      m.mesh.position.addScaledVector(m.vel, simDt);
      m.mesh.rotation.x += m.angVel.x * simDt;
      m.mesh.rotation.z += m.angVel.z * simDt;
      if (m.mesh.position.y < 0.06) {
        m.mesh.position.y = 0.06;
        m.vel.y *= -0.22;
        m.vel.x *= 0.6;
        m.vel.z *= 0.6;
        m.angVel.multiplyScalar(0.5);
      }
      if (m.life <= 0) {
        this.scene.remove(m.mesh);
        this.droppedMags.splice(i, 1);
      }
    }

    // Update tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= rawDt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Update sparks
    let spCount = 0;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= simDt;
      sp.vel.y -= 14 * gravityScale * simDt;
      sp.pos.addScaledVector(sp.vel, simDt);
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      _mat4.makeScale(sp.life * 2.5, sp.life * 2.5, sp.life * 2.5);
      _mat4.setPosition(sp.pos);
      this.sparkMesh.setMatrixAt(spCount++, _mat4);
    }
    this.sparkMesh.count = spCount;
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    // Update expanding explosion fireballs
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += rawDt;
      const t = Math.min(1, ex.age / ex.maxAge);
      const scale = 0.4 + t * ex.maxScale;
      ex.mesh.scale.setScalar(scale);
      const mat = ex.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - t * t);
      mat.color.setHex(t < 0.35 ? 0xffd166 : t < 0.7 ? 0xf97316 : 0x7c2d12);
      ex.light.intensity = Math.max(0, (1 - t) * 16);
      if (ex.age >= ex.maxAge) {
        this.scene.remove(ex.mesh);
        this.scene.remove(ex.light);
        mat.dispose();
        this.explosions.splice(i, 1);
      }
    }

    // Periodic throttled HUD sync (~20Hz)
    this.hudThrottle += rawDt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private collidesPlayer(x: number, z: number): boolean {
    if (!this.map) return false;
    const r = 0.42;
    for (let i = 0; i < this.map.colliders.length; i++) {
      const c = this.map.colliders[i];
      if (c.maxY < 0.5 || c.minY > 1.8) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private handleDummySpeak = (
    dummy: RagdollDummy,
    text: string,
    mood: 'calm' | 'panic' | 'hostile' | 'pain'
  ): void => {
    this.audio.speakLine(text, mood, this.settings.dummyVoices, dummy.voicePitchOffset);
  };

  private handleDummyAttackPlayer = (
    dummy: RagdollDummy,
    damage: number,
    isRanged: boolean,
    _muzzlePos: THREE.Vector3
  ): void => {
    // Far-away dummy gunfire damage is completely removed!
    if (isRanged) return;
    if (this.mods.godMode) return;
    if (this.mode !== 'playing' || this.bagOpen) return;
    const dist = dummy.worldPos.distanceTo(this.playerPos);
    if (dist > 2.2) return;
    this.playerHp = Math.max(0, this.playerHp - damage);
    this.playerHurtFlash = 0.85;
    this.playerRegenDelay = 4.2;
    this.shakeAmp = Math.min(0.08, this.shakeAmp + 0.032);
    this.audio.playPlayerHurt();
    if (this.playerHp <= 0) {
      this.playerHp = this.playerMaxHp;
      if (this.map) {
        this.playerPos.set(this.map.playerSpawn.x, 1.65, this.map.playerSpawn.z);
        this.yaw = this.map.playerYaw;
      }
      this.playerHurtFlash = 1.0;
    }
  };

  private collectSpeechBubbles(): SpeechBubbleData[] {
    if (this.mode !== 'playing' || this.bagOpen) return [];
    const list: { dist: number; data: SpeechBubbleData }[] = [];
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      if (d.speechTimer <= 0 || !d.speechText) continue;
      const headPos = d.nodes[NODE_HEAD].pos;
      const dist = headPos.distanceTo(this.camera.position);
      if (dist > 34) continue;
      this.projVec.set(headPos.x, headPos.y + 0.44, headPos.z);
      this.projVec.project(this.camera);
      if (this.projVec.z >= 1 || this.projVec.z < -1) continue;
      const sx = (this.projVec.x * 0.5 + 0.5) * 100;
      const sy = (-this.projVec.y * 0.5 + 0.5) * 100;
      if (sx < 4 || sx > 96 || sy < 6 || sy > 90) continue;
      const fade = Math.min(1, d.speechTimer * 2.2);
      const scale = THREE.MathUtils.clamp(1.12 - dist * 0.018, 0.72, 1.08);
      list.push({
        dist,
        data: {
          id: d.id,
          text: d.speechText,
          x: sx,
          y: sy,
          mood: d.speechMood,
          opacity: fade,
          scale,
        },
      });
    }
    list.sort((a, b) => a.dist - b.dist);
    return list.slice(0, 5).map((item) => item.data);
  }

  private emitHud(): void {
    const id = this.getCurrentWeaponId();
    const def = WEAPON_MAP[id];
    const att = this.attachmentsMap[id];
    const comp = computeWeaponStats(def, att);
    const ammo = this.ammoState.get(id) ?? { inMag: comp.effectiveMag, reserve: def.reserveAmmo };
    const alive = this.dummies.filter((d) => d.isAlive).length;
    const activeModsCount = Object.values(this.mods).filter(Boolean).length;
    const criminalsRemaining = this.dummies.filter((d) => d.role === 'criminal' && d.isAlive && !d.isSurrendered).length;
    const hostagesSafe = this.dummies.filter((d) => d.role === 'hostage' && d.isAlive).length;
    this.callbacks.onHudUpdate({
      armed: this.armed,
      weaponId: id,
      weaponName: def.name,
      caliber: def.caliber,
      ammoInMag: ammo.inMag,
      magCapacity: comp.effectiveMag,
      reserveAmmo: ammo.reserve,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? Math.min(1, this.reloadTimer / this.reloadDuration) : 0,
      isAds: this.isAds,
      isSlowMo: this.isSlowMo || this.killSlowMoTimer > 0,
      isLocked: this.pointerLocked,
      hitMarker: this.hitMarker,
      dummyAlive: alive,
      dummyTotal: this.dummies.length,
      kills: this.kills,
      headshots: this.headshots,
      rangeScore: this.rangeScore,
      fps: this.currentFps,
      bagOpen: this.bagOpen,
      bodyCamActive: this.settings.bodyCamOverlay && this.characterConfig.bodyCamEnabled,
      currentMapName: this.mapId,
      laserOn: comp.hasLaser,
      suppressed: comp.isSuppressed,
      lastHitZone: this.lastHitZone,
      fireHint: this.pointerLocked ? '' : this.armed ? 'Click viewport to lock aim or drag to look' : 'Press [B] or tap Bag to pull out a weapon',
      gameMode: this.gameMode,
      dummyBehavior: this.settings.dummyBehavior,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      playerHurtFlash: this.playerHurtFlash,
      speechBubbles: this.collectSpeechBubbles(),
      activeModsCount,
      nightVisionActive: this.mods.nightVision,
      livestreamActive: this.mods.livestream,
      streamViewers: this.streamViewers,
      streamLikes: this.streamLikes,
      streamElapsed: this.streamElapsed,
      streamComments: [...this.streamComments],
      isSwatMode: this.isSwatSession(),
      scenarioId: this.scenarioId,
      scenarioTitle: this.scenarioTitle,
      scenarioObjective: this.scenarioObjective,
      criminalsRemaining,
      criminalsTotal: this.criminalsTotal,
      suspectsArrested: this.suspectsArrested,
      hostagesSafe,
      hostagesTotal: this.hostagesTotal,
      missionStatus: this.missionStatus,
      missionElapsed: this.missionElapsed,
      swatScore: this.swatScore,
      flashbangCount: this.flashbangCount,
      breachFlash: this.breachFlash,
      lastCallout: this.lastCallout,
      flashlightOn: false,
      lightingMode: 'default',
      pauseOpen: false,
      killFeed: [],
      stamina: 100,
      isSprinting: false,
      activeWeaponCategory: def.category,
    });
  }

  public getAmmoSnapshot(): Record<string, { inMag: number; reserve: number }> {
    const out: Record<string, { inMag: number; reserve: number }> = {};
    this.ammoState.forEach((val, key) => {
      out[key] = { ...val };
    });
    return out;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    this.clearCurrentMap();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
