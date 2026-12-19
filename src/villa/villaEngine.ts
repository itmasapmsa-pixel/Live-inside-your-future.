import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  EnvironmentState,
  FloorId,
  GraphicsQuality,
  LivingInteractionState,
  SmartDevice,
} from '../types/smartHome';
import { createVillaTextures } from './textures';
import {
  buildBed,
  buildBilliardsTable,
  buildBathroom,
  buildCeilingFan,
  buildCoffeeTable,
  buildDiningSet,
  buildKitchen,
  buildLuxuryCar,
  buildPlayerAvatar,
  buildSofa,
  buildTree,
  buildTv,
} from './furnitureBuilder';
import { FLOOR_HEIGHT, STAIR_RAMPS, VILLA_ROOMS, detectRoomAt } from './villaLayout';

export type CameraMode = 'first_person' | 'third_person' | 'orbit';
export type FloorCutaway = 'all' | FloorId;

export interface NearbyInteraction {
  actionId: string;
  label: string;
  hint: string;
}

export interface VillaSnapshot {
  devices: SmartDevice[];
  environment: EnvironmentState;
  living: LivingInteractionState;
  graphicsQuality: GraphicsQuality;
}

export interface MobileInput {
  moveX: number; // -1..1
  moveZ: number; // -1..1
  run: boolean;
}

export interface VillaEngineCallbacks {
  onRoomChange: (roomId: string, roomName: string, floorId: FloorId) => void;
  onNearbyInteraction: (interaction: NearbyInteraction | null) => void;
  onInteract: (actionId: string) => void;
  onDeviceClick: (deviceId: string) => void;
  onTogglePause?: () => void;
  onPostureAutoStand?: () => void;
}

interface InteractiveAnchor {
  actionId: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
}

interface AnimatedCurtain {
  deviceId: string;
  leftPanel: THREE.Mesh;
  rightPanel: THREE.Mesh;
  baseWidth: number;
  currentOpen: number;
}

interface AnimatedLight {
  deviceId: string;
  bulbMat: THREE.MeshStandardMaterial;
  pointLight?: THREE.PointLight;
  baseIntensity: number;
}

interface AnimatedFan {
  deviceId: string;
  blades: THREE.Group;
  angle: number;
}

interface AnimatedDoor {
  deviceId: string;
  pivot: THREE.Group;
  openAngle: number;
  currentAngle: number;
}

function detectSoftwareGl(): boolean {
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

export class VillaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private orbit: OrbitControls;
  private isSoftwareGl: boolean;
  private textures: ReturnType<typeof createVillaTextures>;
  private pmrem: THREE.PMREMGenerator;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private rainPoints: THREE.Points;
  private poolWaterMesh!: THREE.Mesh;
  private treeGroups: THREE.Group[] = [];

  private floorGroups: Record<FloorId, THREE.Group> = {
    ground: new THREE.Group(),
    first: new THREE.Group(),
    second: new THREE.Group(),
  };
  private roofGroup = new THREE.Group();

  private animatedLights: AnimatedLight[] = [];
  private animatedCurtains: AnimatedCurtain[] = [];
  private animatedFans: AnimatedFan[] = [];
  private animatedDoors: AnimatedDoor[] = [];
  private garageDoorMesh!: THREE.Mesh;
  private garageDoorOpen = 0;

  private fridgeDoorLeft!: THREE.Object3D;
  private fridgeDoorRight!: THREE.Object3D;
  private cabinetDoors: THREE.Object3D[] = [];
  private stoveBurnerMat!: THREE.MeshStandardMaterial;
  private livingTvMat!: THREE.MeshStandardMaterial;
  private theatreScreenMat!: THREE.MeshStandardMaterial;
  private guestTapStream!: THREE.Mesh;
  private guestShowerStream!: THREE.Points;
  private masterTapStream!: THREE.Mesh;
  private masterShowerStream!: THREE.Points;
  private bedLampMats: THREE.MeshStandardMaterial[] = [];

  private avatar: ReturnType<typeof buildPlayerAvatar>;
  private interactiveAnchors: InteractiveAnchor[] = [];
  private clickableObjects: THREE.Object3D[] = [];

  // Player physics state
  private playerPos = new THREE.Vector3(0, 0, 21.0); // Start right outside main gate courtyard
  private playerVelY = 0;
  private playerYaw = 0; // 0 = facing -Z (toward the villa!)
  private playerPitch = 0.03;
  private grounded = true;
  private walkCycle = 0;
  private currentRoomId = 'garden';
  private activeNearby: NearbyInteraction | null = null;

  // Input state
  private keys = new Set<string>();
  private shiftHeld = false;
  private mobileInput: MobileInput = { moveX: 0, moveZ: 0, run: false };
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private paused = false;
  private lastPosture: LivingInteractionState['posture'] = 'standing';

  // Camera & state
  private cameraMode: CameraMode = 'orbit';
  private cutaway: FloorCutaway = 'all';
  private snapshot: VillaSnapshot;
  private callbacks: VillaEngineCallbacks;

  // Render loop
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private _vecA = new THREE.Vector3();
  private _vecB = new THREE.Vector3();
  private _raycaster = new THREE.Raycaster();
  private _pointer = new THREE.Vector2();
  private _skyDay = new THREE.Color(0x8ec5e8);
  private _skyDusk = new THREE.Color(0x1f2b4d);
  private _skyNight = new THREE.Color(0x060b18);
  private _skyCloudy = new THREE.Color(0x4b5c73);
  private _skyTemp = new THREE.Color();

  constructor(
    container: HTMLElement,
    initialSnapshot: VillaSnapshot,
    initialCameraMode: CameraMode,
    callbacks: VillaEngineCallbacks
  ) {
    this.container = container;
    this.snapshot = initialSnapshot;
    this.cameraMode = initialCameraMode;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x101c34);
    this.scene.fog = new THREE.FogExp2(0x101c34, 0.011);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.12, 220);
    this.camera.position.set(-22, 14.5, 32);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.style.outline = 'none';
    container.appendChild(this.renderer.domElement);
    // Focus canvas immediately so keyboard controls respond on entry
    window.setTimeout(() => {
      if (!this.disposed) this.renderer.domElement.focus({ preventScroll: true });
    }, 50);

    // Studio RoomEnvironment reflection map for PBR metals & glass
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.textures = createVillaTextures(this.renderer);

    // Orbit Controls
    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.enableDamping = !this.isSoftwareGl;
    this.orbit.dampingFactor = 0.06;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.04;
    this.orbit.minDistance = 6;
    this.orbit.maxDistance = 68;
    this.orbit.target.set(0, 4.2, 2);
    this.orbit.enabled = initialCameraMode === 'orbit';
    this.orbit.update();

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x88b5ea, 0x2c2824, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfba, 1.85);
    this.sunLight.position.set(-26, 22, 28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -30;
    this.sunLight.shadow.camera.right = 30;
    this.sunLight.shadow.camera.top = 28;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x6da6d8, 0.45);
    this.fillLight.position.set(24, 14, -22);
    this.scene.add(this.fillLight);

    // Build entire world
    this.scene.add(this.floorGroups.ground, this.floorGroups.first, this.floorGroups.second, this.roofGroup);
    this.buildEstateAndPool();
    this.buildGroundFloor();
    this.buildFirstFloor();
    this.buildSecondFloor();
    this.buildRoofAndSolar();
    this.buildStaircases();
    this.buildInteractionAnchors();

    // Player avatar (visible in third-person mode)
    this.avatar = buildPlayerAvatar();
    this.avatar.group.visible = initialCameraMode === 'third_person';
    this.scene.add(this.avatar.group);

    // Weather rain particle system
    this.rainPoints = this.buildRainSystem();
    this.scene.add(this.rainPoints);

    // Initial environment & device sync
    this.applyEnvironment(initialSnapshot.environment);
    this.applyDevices(initialSnapshot.devices);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private wallMat(color = 0xe8e4dc, rough = 0.72) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.04 });
  }

  private glassMat(opacity = 0.28) {
    return new THREE.MeshStandardMaterial({
      color: 0x93c5e8,
      transparent: true,
      opacity,
      roughness: 0.06,
      metalness: 0.25,
      depthWrite: false,
    });
  }

  private addBox(
    parent: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    cast = true,
    receive = true
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  private addFixture(
    parent: THREE.Group,
    deviceId: string,
    x: number,
    y: number,
    z: number,
    size: [number, number, number] = [1.4, 0.08, 0.35],
    withPointLight = true,
    pointIntensity = 12,
    defaultColor = 0xffe4b8
  ) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: defaultColor,
      emissive: defaultColor,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), bulbMat);
    mesh.position.set(x, y, z);
    mesh.userData.deviceId = deviceId;
    this.clickableObjects.push(mesh);
    parent.add(mesh);

    let pointLight: THREE.PointLight | undefined;
    if (withPointLight) {
      pointLight = new THREE.PointLight(defaultColor, pointIntensity, 14, 1.8);
      pointLight.position.set(x, y - 0.35, z);
      parent.add(pointLight);
    }

    this.animatedLights.push({ deviceId, bulbMat, pointLight, baseIntensity: pointIntensity });
  }

  private addCurtain(
    parent: THREE.Group,
    deviceId: string,
    x: number,
    y: number,
    z: number,
    totalWidth: number,
    height: number,
    rotY = 0
  ) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    const mat = new THREE.MeshStandardMaterial({
      map: this.textures.fabric,
      color: 0xf1ece3,
      roughness: 0.92,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const half = totalWidth / 2;
    const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(half, height, 0.06), mat);
    leftPanel.position.set(-half / 2, height / 2, 0);
    leftPanel.userData.deviceId = deviceId;
    this.clickableObjects.push(leftPanel);

    const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(half, height, 0.06), mat);
    rightPanel.position.set(half / 2, height / 2, 0);
    rightPanel.userData.deviceId = deviceId;
    this.clickableObjects.push(rightPanel);

    group.add(leftPanel, rightPanel);
    parent.add(group);
    this.animatedCurtains.push({ deviceId, leftPanel, rightPanel, baseWidth: totalWidth, currentOpen: 0.7 });
  }

  private addDoor(
    parent: THREE.Group,
    deviceId: string,
    x: number,
    y: number,
    z: number,
    width = 1.25,
    height = 2.6,
    rotY = 0,
    openAngle = Math.PI * 0.48,
    color = 0x3b2619
  ) {
    const container = new THREE.Group();
    container.position.set(x, y, z);
    container.rotation.y = rotY;

    const pivot = new THREE.Group();
    pivot.position.set(-width / 2, 0, 0);
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.08),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.12 })
    );
    doorMesh.position.set(width / 2, height / 2, 0);
    doorMesh.castShadow = true;
    doorMesh.userData.deviceId = deviceId;
    this.clickableObjects.push(doorMesh);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.92 })
    );
    handle.position.set(width - 0.16, 1.1, 0);
    doorMesh.add(handle);

    pivot.add(doorMesh);
    container.add(pivot);
    parent.add(container);
    this.animatedDoors.push({ deviceId, pivot, openAngle, currentAngle: 0 });
  }

  private buildEstateAndPool() {
    const g = this.floorGroups.ground;

    // Vast landscaped lawn extending smoothly toward horizon fog
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.94, metalness: 0.02 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.05;
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Asphalt driveway leading to the 2-bay garage
    const drive = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.08, 17),
      new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.88 })
    );
    drive.position.set(8.2, -0.01, 18.2);
    drive.receiveShadow = true;
    g.add(drive);

    // Travertine main entrance stepping path
    const pathMat = new THREE.MeshStandardMaterial({ map: this.textures.travertine, roughness: 0.65 });
    for (let i = 0; i < 6; i++) {
      this.addBox(g, 3.6, 0.1, 1.5, 0, 0.01, 11.4 + i * 2.1, pathMat, false, true);
    }

    // Main architectural entry gate pillars
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x202733, roughness: 0.52, metalness: 0.25 });
    this.addBox(g, 0.9, 2.5, 0.9, -3.2, 1.25, 24.5, darkStone);
    this.addBox(g, 0.9, 2.5, 0.9, 3.2, 1.25, 24.5, darkStone);
    this.addBox(g, 19, 1.4, 0.35, -13, 0.7, 24.5, darkStone);
    this.addBox(g, 14, 1.4, 0.35, 19.5, 0.7, 24.5, darkStone);

    // Infinity Swimming Pool + Teak Deck
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.teakDeck, roughness: 0.62 });
    this.addBox(g, 16.5, 0.14, 11.2, -10.5, 0.04, 16.2, teakMat, false, true);

    const poolBasin = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.28, 6.2),
      new THREE.MeshStandardMaterial({ map: this.textures.poolTile, roughness: 0.22, metalness: 0.15 })
    );
    poolBasin.position.set(-10.2, 0.01, 16.2);
    g.add(poolBasin);

    this.poolWaterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 5.8, 12, 6),
      new THREE.MeshPhysicalMaterial({
        color: 0x06b6d4,
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.76,
        clearcoat: 1,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
      })
    );
    this.poolWaterMesh.rotation.x = -Math.PI / 2;
    this.poolWaterMesh.position.set(-10.2, 0.17, 16.2);
    g.add(this.poolWaterMesh);

    // Pool LED rim fixture bound to `pool_led`
    this.addFixture(g, 'pool_led', -10.2, 0.16, 13.35, [11.0, 0.06, 0.08], true, 16, 0x06b6d4);

    // Pool loungers
    for (const lx of [-13.2, -11.2, -9.2]) {
      const lounger = new THREE.Group();
      const base = this.addBox(lounger, 0.85, 0.26, 2.05, 0, 0.22, 0, new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.5 }));
      base.position.y = 0.22;
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.1, 1.92),
        new THREE.MeshStandardMaterial({ color: 0xe6e1d7, roughness: 0.85 })
      );
      cushion.position.y = 0.39;
      lounger.add(cushion);
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.1, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xe6e1d7, roughness: 0.85 })
      );
      back.position.set(0, 0.56, -0.78);
      back.rotation.x = 0.52;
      lounger.add(back);
      lounger.position.set(lx, 0.11, 11.9);
      g.add(lounger);
    }

    // Outdoor Firepit Lounge
    const fireBase = this.addBox(g, 2.4, 0.42, 1.2, -16.8, 0.32, 15.8, darkStone);
    fireBase.userData.deviceId = 'grd_bollards';
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff7700, emissiveIntensity: 1.8 })
    );
    flame.position.set(-16.8, 0.62, 15.8);
    g.add(flame);

    // Garden Path Bollard lights
    for (const [bx, bz] of [[-2.4, 13.5], [2.4, 13.5], [-2.4, 18.5], [2.4, 18.5], [-2.4, 22.8], [2.4, 22.8]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.16), darkStone);
      post.position.set(bx, 0.4, bz);
      g.add(post);
      this.addFixture(g, 'grd_bollards', bx, 0.72, bz, [0.18, 0.12, 0.18], false, 0, 0xffcf86);
    }
    this.addFixture(g, 'grd_trees', -18.5, 0.4, 21.5, [0.24, 0.14, 0.24], true, 12, 0x7dd3fc);

    // Landscaped Trees framing the estate
    const treeCoords: [number, number, number][] = [
      [-21, 18, 1.35],
      [-22, 8, 1.2],
      [-19, -8, 1.4],
      [-10, -16, 1.5],
      [2, -17, 1.35],
      [15, -14, 1.45],
      [20, 4, 1.25],
      [19, 17, 1.3],
      [15, 22, 1.15],
      [-19, 24, 1.25],
    ];
    for (const [tx, tz, sc] of treeCoords) {
      const t = buildTree(sc);
      t.position.set(tx, -0.04, tz);
      this.scene.add(t);
      this.treeGroups.push(t);
    }
  }

  private buildGroundFloor() {
    const g = this.floorGroups.ground;
    const marbleMat = new THREE.MeshStandardMaterial({ map: this.textures.marble, roughness: 0.2, metalness: 0.08 });
    const walnutMat = new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.55 });
    const travMat = new THREE.MeshStandardMaterial({ map: this.textures.travertine, roughness: 0.65 });
    const concMat = new THREE.MeshStandardMaterial({ map: this.textures.concrete, roughness: 0.45 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35, metalness: 0.72 });

    // Main floor slab
    this.addBox(g, 26, 0.24, 20, 0, -0.1, 0, marbleMat, false, true);
    // Garage polished concrete overlay
    this.addBox(g, 8.6, 0.04, 7.6, 8.3, 0.04, 5.8, concMat, false, true);

    // Exterior architectural walls (leaving generous glazed openings facing south/pool)
    this.addBox(g, 26, FLOOR_HEIGHT, 0.35, 0, FLOOR_HEIGHT / 2, -9.8, travMat); // North back wall
    this.addBox(g, 0.35, FLOOR_HEIGHT, 20, -12.8, FLOOR_HEIGHT / 2, 0, travMat); // West wall
    this.addBox(g, 0.35, FLOOR_HEIGHT, 20, 12.8, FLOOR_HEIGHT / 2, 0, travMat); // East wall

    // Front South facade mullions + panoramic glass
    this.addBox(g, 1.4, FLOOR_HEIGHT, 0.38, -12.2, FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 1.4, FLOOR_HEIGHT, 0.38, -3.2, FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 1.6, FLOOR_HEIGHT, 0.38, 3.6, FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 0.8, FLOOR_HEIGHT, 0.38, 12.4, FLOOR_HEIGHT / 2, 9.8, bronzeMat);

    // Living Room panoramic front glass
    const livGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.9, 0.08), this.glassMat(0.24));
    livGlass.position.set(-7.6, 1.95, 9.8);
    g.add(livGlass);

    // Main Entrance Door
    this.addDoor(g, 'ent_main_door', 0, 0, 9.8, 2.0, 3.1, 0, Math.PI * 0.45, 0x3b2619);

    // Garage overhead sectional glass door (animated vertically!)
    this.garageDoorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 3.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1b2432, roughness: 0.25, metalness: 0.65 })
    );
    this.garageDoorMesh.position.set(8.2, 1.55, 9.8);
    this.garageDoorMesh.castShadow = true;
    this.garageDoorMesh.userData.deviceId = 'gar_door';
    this.clickableObjects.push(this.garageDoorMesh);
    g.add(this.garageDoorMesh);

    // Interior feature walls (walnut paneling + room separators with open passageways)
    this.addBox(g, 0.24, FLOOR_HEIGHT, 5.2, -3.6, FLOOR_HEIGHT / 2, -6.5, walnutMat);
    this.addBox(g, 0.24, FLOOR_HEIGHT, 10.5, 4.0, FLOOR_HEIGHT / 2, -4.4, this.wallMat());
    this.addBox(g, 0.24, FLOOR_HEIGHT, 4.5, 4.0, FLOOR_HEIGHT / 2, 7.2, this.wallMat());
    this.addBox(g, 7.4, FLOOR_HEIGHT, 0.22, 8.8, FLOOR_HEIGHT / 2, -2.5, this.wallMat());
    this.addBox(g, 5.8, FLOOR_HEIGHT, 0.22, 9.6, FLOOR_HEIGHT / 2, 2.0, this.wallMat());

    // Bedroom & Bath doors
    this.addDoor(g, 'gst_door', 4.0, 0, -5.8, 1.15, 2.5, Math.PI / 2);

    // Living Room furniture
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.03, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.96 })
    );
    rug.position.set(-7.6, 0.04, 4.6);
    g.add(rug);
    const sofa = buildSofa();
    sofa.position.set(-7.6, 0.02, 5.0);
    sofa.rotation.y = Math.PI;
    g.add(sofa);
    const coffee = buildCoffeeTable();
    coffee.position.set(-7.6, 0.02, 3.4);
    g.add(coffee);
    const wallPanel = this.addBox(g, 4.8, 3.4, 0.16, -7.6, 1.7, 0.2, walnutMat);
    wallPanel.receiveShadow = true;
    const tvObj = buildTv(2.6, 1.45);
    tvObj.group.position.set(-7.6, 1.8, 0.31);
    tvObj.group.userData.deviceId = 'liv_tv';
    this.livingTvMat = tvObj.screenMat;
    this.clickableObjects.push(tvObj.group);
    g.add(tvObj.group);

    // Living ceiling fan + lights + curtain
    const livFan = buildCeilingFan();
    livFan.group.position.set(-7.6, 3.9, 4.2);
    g.add(livFan.group);
    this.animatedFans.push({ deviceId: 'liv_fan', blades: livFan.blades, angle: 0 });
    this.addFixture(g, 'liv_ceiling', -7.6, 3.94, 4.2, [2.6, 0.08, 0.25], true, 16, 0xffebd0);
    this.addFixture(g, 'liv_cove', -7.6, 3.85, 0.55, [4.6, 0.08, 0.12], false, 0, 0x22d3ee);
    this.addCurtain(g, 'liv_curtain', -7.6, 0.05, 9.48, 8.0, 3.8, 0);

    // Grand Entrance Chandelier
    this.addFixture(g, 'ent_chandelier', 0, 3.7, 7.2, [1.2, 0.45, 1.2], true, 16, 0xffdca3);
    this.addFixture(g, 'ent_cove', 0, 3.9, 9.3, [3.2, 0.08, 0.12], false, 0, 0x22d3ee);

    // Dining Room
    const dining = buildDiningSet();
    dining.position.set(-8.2, 0.02, -5.0);
    g.add(dining);
    this.addFixture(g, 'din_pendant', -8.2, 2.75, -5.0, [2.2, 0.12, 0.28], true, 13, 0xffdfb0);
    const dinFan = buildCeilingFan();
    dinFan.group.position.set(-8.2, 3.9, -5.0);
    g.add(dinFan.group);
    this.animatedFans.push({ deviceId: 'din_fan', blades: dinFan.blades, angle: 0 });
    this.addCurtain(g, 'din_curtain', -12.4, 0.05, -5.0, 4.2, 3.7, Math.PI / 2);

    // Modern Kitchen
    const kitchen = buildKitchen();
    kitchen.group.position.set(0.2, 0.02, -6.2);
    g.add(kitchen.group);
    this.fridgeDoorLeft = kitchen.fridgeDoorLeft;
    this.fridgeDoorRight = kitchen.fridgeDoorRight;
    this.cabinetDoors = kitchen.cabinetDoors;
    this.stoveBurnerMat = kitchen.burnerMat;
    this.addFixture(g, 'kit_ceiling', 0.2, 3.9, -5.6, [3.2, 0.08, 0.24], true, 15, 0xfff3dc);
    this.addFixture(g, 'kit_island', 0.2, 0.86, -5.4, [3.2, 0.05, 0.08], false, 0, 0xf5c77e);

    // Guest Bedroom
    const guestBed = buildBed(2.0, false);
    guestBed.group.position.set(8.6, 0.02, -7.2);
    g.add(guestBed.group);
    this.bedLampMats.push(guestBed.lampMat);
    this.addFixture(g, 'gst_light', 8.6, 3.85, -6.0, [1.8, 0.08, 0.22], true, 12);
    this.addCurtain(g, 'gst_curtain', 12.4, 0.05, -6.0, 3.8, 3.5, Math.PI / 2);

    // Guest Bathroom
    const gb = buildBathroom(true);
    gb.group.position.set(6.2, 0.02, -0.2);
    g.add(gb.group);
    this.guestTapStream = gb.tapStream;
    this.guestShowerStream = gb.showerStream;
    this.addFixture(g, 'gb_light', 6.2, 3.7, -0.4, [1.0, 0.08, 0.2], true, 9, 0xe8f4ff);

    // Utility Room (Solar inverter + battery wall + water pump cylinder)
    this.addBox(g, 0.55, 1.5, 0.9, 12.1, 0.9, -0.6, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 }));
    this.addFixture(g, 'utl_light', 10.6, 3.7, -0.4, [1.0, 0.08, 0.16], true, 8, 0xeef6ff);

    // Garage: Two luxury EVs + linear LED
    const car1 = buildLuxuryCar(0x1e293b);
    car1.position.set(6.4, 0.06, 5.8);
    g.add(car1);
    const car2 = buildLuxuryCar(0xdbe2ea);
    car2.position.set(10.0, 0.06, 5.8);
    g.add(car2);
    this.addFixture(g, 'gar_light', 8.2, 3.78, 5.8, [4.6, 0.08, 0.26], true, 14, 0xe6f4ff);
  }

  private buildFirstFloor() {
    const g = this.floorGroups.first;
    const y0 = FLOOR_HEIGHT;
    const oakMat = new THREE.MeshStandardMaterial({ map: this.textures.oakFloor, roughness: 0.42 });
    const travMat = new THREE.MeshStandardMaterial({ map: this.textures.travertine, roughness: 0.62 });
    const walnutMat = new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.54 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35, metalness: 0.72 });

    // Main floor slab with small central void around stairwells
    this.addBox(g, 26, 0.26, 20, 0, y0 - 0.1, 0, oakMat, true, true);
    // Cantilevered Balcony Terrace slab
    this.addBox(g, 16.5, 0.26, 3.8, -4.4, y0 - 0.1, 11.4, travMat, true, true);
    // Frameless glass railing around balcony
    g.add(new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.15, 0.06), this.glassMat(0.32)).translateX(-4.4).translateY(y0 + 0.58).translateZ(13.2));
    this.addFixture(g, 'bal_light', -4.4, y0 + 0.06, 13.0, [14, 0.06, 0.08], false, 0, 0xffd89c);

    // Exterior envelope
    this.addBox(g, 26, FLOOR_HEIGHT, 0.32, 0, y0 + FLOOR_HEIGHT / 2, -9.8, travMat);
    this.addBox(g, 0.32, FLOOR_HEIGHT, 20, -12.8, y0 + FLOOR_HEIGHT / 2, 0, travMat);
    this.addBox(g, 0.32, FLOOR_HEIGHT, 20, 12.8, y0 + FLOOR_HEIGHT / 2, 0, travMat);
    // South cantilevered glass wall
    this.addBox(g, 0.9, FLOOR_HEIGHT, 0.35, -12.4, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 1.2, FLOOR_HEIGHT, 0.35, -3.5, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 1.2, FLOOR_HEIGHT, 0.35, 3.8, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 0.9, FLOOR_HEIGHT, 0.35, 12.4, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    const f1Glass = new THREE.Mesh(new THREE.BoxGeometry(24.4, 3.8, 0.08), this.glassMat(0.24));
    f1Glass.position.set(0, y0 + 1.9, 9.8);
    g.add(f1Glass);

    // Interior partitions
    this.addBox(g, 0.22, FLOOR_HEIGHT, 18.8, -3.6, y0 + FLOOR_HEIGHT / 2, 0.2, this.wallMat());
    this.addBox(g, 0.22, FLOOR_HEIGHT, 18.8, 4.0, y0 + FLOOR_HEIGHT / 2, 0.2, this.wallMat());
    this.addDoor(g, 'mst_door', -3.6, y0, 3.8, 1.2, 2.5, Math.PI / 2);

    // Master Bedroom Suite
    const masterBed = buildBed(2.5, true);
    masterBed.group.position.set(-8.2, y0 + 0.03, 3.8);
    masterBed.group.rotation.y = Math.PI / 2;
    g.add(masterBed.group);
    this.bedLampMats.push(masterBed.lampMat);
    this.addFixture(g, 'mst_ceiling', -8.0, y0 + 3.9, 5.2, [2.6, 0.08, 0.28], true, 16, 0xffdfb0);
    this.addFixture(g, 'mst_bedside', -10.8, y0 + 2.4, 3.8, [0.22, 0.14, 2.6], false, 0, 0xffd08a);
    const mstFan = buildCeilingFan();
    mstFan.group.position.set(-7.6, y0 + 3.9, 5.2);
    g.add(mstFan.group);
    this.animatedFans.push({ deviceId: 'mst_fan', blades: mstFan.blades, angle: 0 });
    this.addCurtain(g, 'mst_curtain', -8.0, y0 + 0.05, 9.48, 8.2, 3.7, 0);

    // Dressing Area walnut wardrobes
    this.addBox(g, 4.4, 3.0, 0.55, -10.2, y0 + 1.5, -3.8, walnutMat);
    this.addFixture(g, 'drs_light', -10.0, y0 + 3.7, -2.0, [2.2, 0.08, 0.16], true, 9, 0xfff0d6);

    // Master Bathroom spa
    const mb = buildBathroom(true);
    mb.group.position.set(-5.5, y0 + 0.03, -5.2);
    g.add(mb.group);
    this.masterTapStream = mb.tapStream;
    this.masterShowerStream = mb.showerStream;
    this.addFixture(g, 'mb_light', -5.5, y0 + 3.7, -5.2, [1.4, 0.08, 0.22], true, 11, 0xe0f2fe);

    // Family Lounge sofa
    const famSofa = buildSofa(0xcfd6e0, 0x222938);
    famSofa.scale.setScalar(0.8);
    famSofa.position.set(0.2, y0 + 0.03, 6.2);
    famSofa.rotation.y = Math.PI;
    g.add(famSofa);
    this.addFixture(g, 'fam_light', 0.2, y0 + 3.9, 5.2, [2.0, 0.08, 0.24], true, 12, 0xffe6be);
    const famFan = buildCeilingFan();
    famFan.group.position.set(0.2, y0 + 3.9, 5.2);
    g.add(famFan.group);
    this.animatedFans.push({ deviceId: 'fam_fan', blades: famFan.blades, angle: 0 });

    // Bedroom 2 & Bedroom 3
    const b2 = buildBed(2.0, false);
    b2.group.position.set(8.8, y0 + 0.03, 6.0);
    g.add(b2.group);
    this.addFixture(g, 'b2_light', 8.4, y0 + 3.85, 5.2, [1.8, 0.08, 0.22], true, 11);
    this.addCurtain(g, 'b2_curtain', 8.2, y0 + 0.05, 9.48, 7.2, 3.6, 0);

    const b3 = buildBed(2.0, false);
    b3.group.position.set(8.8, y0 + 0.03, -6.5);
    g.add(b3.group);
    this.addFixture(g, 'b3_light', 8.4, y0 + 3.85, -5.2, [1.8, 0.08, 0.22], true, 11);
    this.addCurtain(g, 'b3_curtain', 12.4, y0 + 0.05, -5.2, 4.0, 3.5, Math.PI / 2);
  }

  private buildSecondFloor() {
    const g = this.floorGroups.second;
    const y0 = FLOOR_HEIGHT * 2;
    const oakMat = new THREE.MeshStandardMaterial({ map: this.textures.oakFloor, roughness: 0.44 });
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.teakDeck, roughness: 0.58 });
    const travMat = new THREE.MeshStandardMaterial({ map: this.textures.travertine, roughness: 0.62 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35, metalness: 0.72 });

    // Floor slab + Rooftop Terrace deck
    this.addBox(g, 26, 0.26, 20, 0, y0 - 0.1, 0, oakMat, true, true);
    this.addBox(g, 26, 0.26, 5.0, 0, y0 - 0.1, 12.0, teakMat, true, true);
    // Frameless glass terrace rail
    g.add(new THREE.Mesh(new THREE.BoxGeometry(25.6, 1.15, 0.06), this.glassMat(0.3)).translateY(y0 + 0.58).translateZ(14.4));

    // Exterior envelope
    this.addBox(g, 26, FLOOR_HEIGHT, 0.32, 0, y0 + FLOOR_HEIGHT / 2, -9.8, travMat);
    this.addBox(g, 0.32, FLOOR_HEIGHT, 20, -12.8, y0 + FLOOR_HEIGHT / 2, 0, travMat);
    this.addBox(g, 0.32, FLOOR_HEIGHT, 20, 12.8, y0 + FLOOR_HEIGHT / 2, 0, travMat);
    const f2Glass = new THREE.Mesh(new THREE.BoxGeometry(24.4, 3.8, 0.08), this.glassMat(0.24));
    f2Glass.position.set(0, y0 + 1.9, 9.8);
    g.add(f2Glass);
    this.addBox(g, 0.9, FLOOR_HEIGHT, 0.35, -12.4, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);
    this.addBox(g, 0.9, FLOOR_HEIGHT, 0.35, 12.4, y0 + FLOOR_HEIGHT / 2, 9.8, bronzeMat);

    // Interior partitions
    this.addBox(g, 0.22, FLOOR_HEIGHT, 18.8, -3.6, y0 + FLOOR_HEIGHT / 2, 0.2, this.wallMat());
    this.addBox(g, 0.22, FLOOR_HEIGHT, 18.8, 4.0, y0 + FLOOR_HEIGHT / 2, 0.2, this.wallMat());

    // Bedroom 4 & 5
    const b4 = buildBed(2.0, false);
    b4.group.position.set(-8.6, y0 + 0.03, -6.4);
    g.add(b4.group);
    this.addFixture(g, 'b4_light', -8.4, y0 + 3.85, -5.2, [1.8, 0.08, 0.2], true, 11);
    this.addCurtain(g, 'b4_curtain', -12.4, y0 + 0.05, -5.2, 4.0, 3.5, Math.PI / 2);

    const b5 = buildBed(2.0, false);
    b5.group.position.set(8.6, y0 + 0.03, -6.4);
    g.add(b5.group);
    this.addFixture(g, 'b5_light', 8.4, y0 + 3.85, -5.2, [1.8, 0.08, 0.2], true, 11);
    this.addCurtain(g, 'b5_curtain', 12.4, y0 + 0.05, -5.2, 4.0, 3.5, Math.PI / 2);

    // Study Room desk + dual monitors
    const desk = this.addBox(g, 2.6, 0.08, 0.95, 0.2, y0 + 0.78, -6.8, new THREE.MeshStandardMaterial({ color: 0x4b301f, roughness: 0.45 }));
    desk.receiveShadow = true;
    for (const mx of [-0.45, 0.45]) {
      const mon = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.46, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x0ea5e9, emissiveIntensity: 0.55 })
      );
      mon.position.set(0.2 + mx, y0 + 1.18, -7.0);
      g.add(mon);
    }
    this.addFixture(g, 'std_light', 0.2, y0 + 3.85, -6.2, [2.0, 0.08, 0.18], true, 12, 0xf0f7ff);
    this.addCurtain(g, 'std_curtain', 0.2, y0 + 0.05, -9.4, 4.2, 3.4, 0);

    // Home Theatre
    const screen = buildTv(4.8, 2.45);
    screen.group.position.set(-8.1, y0 + 1.9, 0.45);
    screen.group.userData.deviceId = 'ht_projector';
    this.theatreScreenMat = screen.screenMat;
    this.clickableObjects.push(screen.group);
    g.add(screen.group);
    for (const sz of [4.2, 6.4]) {
      const seat = buildSofa(0x282d38, 0x151922);
      seat.scale.set(0.95, 0.95, 0.72);
      seat.position.set(-8.1, y0 + 0.03, sz);
      seat.rotation.y = Math.PI;
      g.add(seat);
    }
    this.addFixture(g, 'ht_light', -8.1, y0 + 3.7, 4.8, [3.6, 0.08, 0.14], true, 10, 0x06b6d4);

    // Entertainment Room (Billiards table + RGB strip)
    const billiards = buildBilliardsTable();
    billiards.position.set(8.2, y0 + 0.03, 5.2);
    g.add(billiards);
    this.addFixture(g, 'ent2_light', 8.2, y0 + 3.85, 5.2, [3.0, 0.08, 0.18], true, 14, 0x38bdf8);
    const eFan = buildCeilingFan();
    eFan.group.position.set(8.2, y0 + 3.85, 5.2);
    g.add(eFan.group);
    this.animatedFans.push({ deviceId: 'ent2_fan', blades: eFan.blades, angle: 0 });

    // Rooftop Terrace sunken lounge fire feature + bollards
    const rfSofa = buildSofa(0x5b6472, 0x2d3544);
    rfSofa.position.set(0, y0 + 0.03, 12.2);
    rfSofa.rotation.y = Math.PI;
    g.add(rfSofa);
    const rfFlame = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.22, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xffc066, emissive: 0xff7700, emissiveIntensity: 1.7 })
    );
    rfFlame.position.set(0, y0 + 0.45, 11.2);
    g.add(rfFlame);
    for (const bx of [-10, -5, 5, 10]) {
      this.addFixture(g, 'roof_lights', bx, y0 + 0.65, 13.8, [0.18, 0.18, 0.18], false, 0, 0xf5c77e);
    }
    this.addFixture(g, 'roof_lights', 0, y0 + 0.7, 13.6, [0.22, 0.16, 0.22], true, 13, 0xf5c77e);
  }

  private buildRoofAndSolar() {
    const r = this.roofGroup;
    const roofY = FLOOR_HEIGHT * 3;
    const travMat = new THREE.MeshStandardMaterial({ map: this.textures.travertine, roughness: 0.64 });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0c1b36,
      roughness: 0.16,
      metalness: 0.88,
    });

    // Cantilevered architectural roof fascia
    this.addBox(r, 27.6, 0.46, 22.8, 0, roofY + 0.18, 1.0, travMat, true, true);
    // Solar PV Array racks (angled south toward sun)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.1), panelMat);
        panel.position.set(-8.8 + col * 4.4, roofY + 0.75, -5.2 + row * 4.2);
        panel.rotation.x = 0.22;
        panel.castShadow = true;
        r.add(panel);
      }
    }
    // Overhead water storage tank housing
    this.addBox(r, 3.2, 1.4, 2.6, 9.6, roofY + 1.05, -6.4, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }));
  }

  private buildStaircases() {
    const walnut = new THREE.MeshStandardMaterial({ color: 0x5c3c27, roughness: 0.48 });
    const glassRail = this.glassMat(0.35);

    STAIR_RAMPS.forEach((ramp, idx) => {
      const target = idx === 0 ? this.floorGroups.ground : this.floorGroups.first;
      const steps = 16;
      const xCenter = (ramp.xMin + ramp.xMax) / 2;
      const width = ramp.xMax - ramp.xMin;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const z = THREE.MathUtils.lerp(ramp.zStart, ramp.zEnd, t);
        const y = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
        this.addBox(target, width, 0.1, 0.42, xCenter, y + 0.08, z, walnut, true, true);
      }
      // Side glass balustrade
      const len = Math.abs(ramp.zEnd - ramp.zStart);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, len), glassRail);
      rail.position.set(ramp.xMax + 0.06, (ramp.yStart + ramp.yEnd) / 2 + 0.55, (ramp.zStart + ramp.zEnd) / 2);
      target.add(rail);
    });
  }

  private buildInteractionAnchors() {
    this.interactiveAnchors = [
      { actionId: 'toggle_main_door', label: 'Open / Close Main Door', position: new THREE.Vector3(0, 1.4, 9.8), radius: 3.4 },
      { actionId: 'sit_sofa', label: 'Sit / Stand Living Sofa', position: new THREE.Vector3(-7.6, 0.6, 5.0), radius: 3.0 },
      { actionId: 'toggle_tv', label: 'Toggle Living Room TV', position: new THREE.Vector3(-7.6, 1.6, 1.0), radius: 3.2 },
      { actionId: 'toggle_fridge', label: 'Open / Close Smart Fridge', position: new THREE.Vector3(3.1, 1.3, -8.3), radius: 3.0 },
      { actionId: 'toggle_cabinet', label: 'Open / Close Kitchen Cabinets', position: new THREE.Vector3(-1.0, 1.6, -8.3), radius: 2.8 },
      { actionId: 'toggle_stove', label: 'Toggle Induction Cooktop', position: new THREE.Vector3(-0.6, 1.0, -8.5), radius: 2.6 },
      { actionId: 'toggle_tap', label: 'Turn Bathroom Tap On / Off', position: new THREE.Vector3(5.4, 1.1, -1.7), radius: 2.4 },
      { actionId: 'toggle_shower', label: 'Toggle Rain Shower', position: new THREE.Vector3(7.4, 1.2, -1.5), radius: 2.4 },
      { actionId: 'toggle_garage', label: 'Open / Close Garage Door', position: new THREE.Vector3(8.2, 1.4, 9.8), radius: 4.5 },
      { actionId: 'toggle_guest_door', label: 'Open / Close Guest Door', position: new THREE.Vector3(4.0, 1.3, -5.8), radius: 2.8 },
      { actionId: 'enter_pool', label: 'Enter / Exit Infinity Pool', position: new THREE.Vector3(-10.2, 0.5, 13.8), radius: 4.0 },
      { actionId: 'sit_outdoor', label: 'Relax by Firepit Lounge', position: new THREE.Vector3(-16.0, 0.6, 15.8), radius: 3.5 },
      { actionId: 'lie_bed', label: 'Lie Down / Wake Up (Master Bed)', position: new THREE.Vector3(-8.2, FLOOR_HEIGHT + 0.8, 3.8), radius: 3.5 },
      { actionId: 'toggle_master_door', label: 'Open / Close Master Door', position: new THREE.Vector3(-3.6, FLOOR_HEIGHT + 1.3, 3.8), radius: 3.0 },
      { actionId: 'toggle_projector', label: 'Toggle Home Theatre Projector', position: new THREE.Vector3(-8.1, FLOOR_HEIGHT * 2 + 1.8, 1.4), radius: 4.0 },
    ];
  }

  private buildRainSystem(): THREE.Points {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 65;
      pos[i * 3 + 1] = Math.random() * 28;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa5d8f3,
      size: 0.14,
      transparent: true,
      opacity: 0.6,
    });
    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    return pts;
  }

  public syncSnapshot(next: VillaSnapshot) {
    this.snapshot = next;
    this.applyEnvironment(next.environment);
    this.applyDevices(next.devices);
    this.applyLivingState(next.living);
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.orbit.enabled = mode === 'orbit';
    this.avatar.group.visible = mode === 'third_person';
    if (mode !== 'orbit' && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    if (mode === 'orbit') {
      this.roofGroup.visible = this.cutaway === 'all';
    } else {
      this.setCutaway('all');
    }
  }

  public setCutaway(cut: FloorCutaway) {
    this.cutaway = cut;
    this.floorGroups.ground.visible = true;
    this.floorGroups.first.visible = cut === 'all' || cut === 'first' || cut === 'second';
    this.floorGroups.second.visible = cut === 'all' || cut === 'second';
    this.roofGroup.visible = cut === 'all';
    if (cut === 'ground') this.orbit.target.set(0, 1.5, 1);
    else if (cut === 'first') this.orbit.target.set(0, FLOOR_HEIGHT + 1.5, 1);
    else if (cut === 'second') this.orbit.target.set(0, FLOOR_HEIGHT * 2 + 1.5, 1);
    else this.orbit.target.set(0, 4.2, 2);
  }

  public teleportToRoom(roomId: string) {
    const room = VILLA_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    this.playerPos.set(room.spawn[0], room.spawn[1], room.spawn[2]);
    this.playerYaw = room.spawn[3];
    this.playerPitch = 0;
    this.playerVelY = 0;
    this.currentRoomId = room.id;
    this.callbacks.onRoomChange(room.id, room.name, room.floorId);

    if (this.cameraMode === 'orbit') {
      this.orbit.target.set(room.spawn[0], room.spawn[1] + 1.6, room.spawn[2] - 1);
      this.camera.position.set(room.spawn[0] + 12, room.spawn[1] + 10, room.spawn[2] + 14);
    }
  }

  public setMobileInput(input: MobileInput) {
    this.mobileInput = input;
  }

  public triggerJump() {
    if (this.grounded) {
      this.playerVelY = 5.6;
      this.grounded = false;
    }
  }

  public triggerNearbyInteract() {
    if (this.activeNearby) {
      this.callbacks.onInteract(this.activeNearby.actionId);
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.shiftHeld = false;
      this.isDraggingLook = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    } else {
      this.focusCanvas();
    }
  }

  public focusCanvas() {
    this.renderer.domElement.focus({ preventScroll: true });
  }

  private applyEnvironment(env: EnvironmentState) {
    const h = env.timeOfDay;
    const sunAngle = ((h - 6) / 12) * Math.PI;
    const isDay = h >= 6 && h <= 18.5;
    const sunHeight = isDay ? Math.sin(sunAngle) : -0.3;

    // Sky color blending (day / golden dusk / deep navy night)
    if (env.weather === 'cloudy' || env.weather === 'rain') {
      const f = THREE.MathUtils.clamp((sunHeight + 0.25) * 1.1, 0.12, 1);
      this._skyTemp.copy(this._skyNight).lerp(this._skyCloudy, f);
    } else if (sunHeight > 0.25) {
      this._skyTemp.copy(this._skyDusk).lerp(this._skyDay, Math.min(1, (sunHeight - 0.25) / 0.55));
    } else if (sunHeight > -0.15) {
      this._skyTemp.copy(this._skyNight).lerp(this._skyDusk, (sunHeight + 0.15) / 0.4);
    } else {
      this._skyTemp.copy(this._skyNight);
    }

    this.scene.background = this._skyTemp;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this._skyTemp);
      this.scene.fog.density = env.weather === 'rain' ? 0.017 : 0.0105;
    }

    const weatherDim = env.weather === 'rain' ? 0.5 : env.weather === 'cloudy' ? 0.72 : 1;
    this.sunLight.position.set(Math.cos(sunAngle) * -36, Math.max(8, Math.sin(sunAngle) * 38), 24);
    this.sunLight.intensity = isDay ? (0.8 + Math.max(0, sunHeight) * 1.6) * weatherDim : 0.38;
    this.sunLight.color.setHex(
      isDay ? (sunHeight < 0.25 ? 0xffb37a : 0xfff0d8) : 0x8fb4f0
    );
    this.hemiLight.intensity = isDay ? 0.85 * weatherDim : 0.36;
    this.rainPoints.visible = env.weather === 'rain';
  }

  private applyDevices(devices: SmartDevice[]) {
    const map = new Map(devices.map((d) => [d.id, d]));

    for (const al of this.animatedLights) {
      const dev = map.get(al.deviceId);
      if (!dev) continue;
      const factor = dev.isOn ? (dev.level ?? 85) / 100 : 0;
      const colHex = dev.color || '#ffe4b8';
      al.bulbMat.color.set(colHex);
      al.bulbMat.emissive.set(colHex);
      al.bulbMat.emissiveIntensity = dev.isOn ? 0.6 + factor * 1.6 : 0;
      if (al.pointLight) {
        al.pointLight.color.set(colHex);
        al.pointLight.intensity = dev.isOn ? al.baseIntensity * factor : 0;
      }
    }

    const poolLed = map.get('pool_led');
    if (this.poolWaterMesh && poolLed) {
      const wm = this.poolWaterMesh.material as THREE.MeshPhysicalMaterial;
      const col = poolLed.isOn ? poolLed.color || '#06b6d4' : '#082c38';
      wm.emissive.set(col);
      wm.emissiveIntensity = poolLed.isOn ? 0.52 * ((poolLed.level ?? 90) / 100) : 0.04;
    }

    const tvDev = map.get('liv_tv');
    if (this.livingTvMat && tvDev) {
      this.livingTvMat.emissiveIntensity = tvDev.isOn ? 0.95 : 0;
    }
    const projDev = map.get('ht_projector');
    if (this.theatreScreenMat && projDev) {
      this.theatreScreenMat.emissiveIntensity = projDev.isOn ? 1.1 : 0;
    }
    const stoveDev = map.get('kit_cooktop');
    if (this.stoveBurnerMat && stoveDev) {
      this.stoveBurnerMat.emissiveIntensity = stoveDev.isOn ? 2.2 : 0;
    }
  }

  private applyLivingState(living: LivingInteractionState) {
    if (this.guestTapStream) this.guestTapStream.visible = living.tapOn;
    if (this.guestShowerStream) this.guestShowerStream.visible = living.showerOn;
    if (this.masterTapStream) this.masterTapStream.visible = living.tapOn;
    if (this.masterShowerStream) this.masterShowerStream.visible = living.showerOn;

    if (living.posture !== this.lastPosture) {
      this.lastPosture = living.posture;
      if (living.posture === 'sitting_sofa') {
        this.playerPos.set(-7.6, 0, 4.9);
      } else if (living.posture === 'sitting_outdoor') {
        this.playerPos.set(-16.0, 0, 15.8);
      } else if (living.posture === 'lying_bed') {
        this.playerPos.set(-8.2, FLOOR_HEIGHT, 3.8);
      } else if (living.posture === 'in_pool') {
        this.playerPos.set(-10.2, -0.45, 16.0);
      }
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { capture: true });
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('click', this.handleClick);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleWindowBlur = () => {
    this.keys.clear();
    this.shiftHeld = false;
    this.isDraggingLook = false;
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.keys.clear();
      this.shiftHeld = false;
      this.isDraggingLook = false;
    }
  };

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return true;
    return false;
  }

  private normalizeKey(e: KeyboardEvent): string[] {
    const out: string[] = [];
    if (e.code) out.push(e.code.toLowerCase());
    if (e.key) out.push(e.key.toLowerCase());
    return out;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isTypingTarget(e.target)) return;

    const code = e.code;
    const key = (e.key || '').toLowerCase();

    if (code === 'Escape' || key === 'escape') {
      e.preventDefault();
      this.callbacks.onTogglePause?.();
      return;
    }

    if (this.paused) return;

    // Prevent browser scroll / button click hijacking on game keys
    if (
      code === 'Space' ||
      key === ' ' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    // If a button or select had focus, blur it so Space/WASD stay locked to movement
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement || active instanceof HTMLSelectElement) {
      active.blur();
      this.focusCanvas();
    }

    const wasDown = this.keys.has(code.toLowerCase()) || this.keys.has(key);
    for (const k of this.normalizeKey(e)) this.keys.add(k);
    this.shiftHeld = e.shiftKey || this.keys.has('shiftleft') || this.keys.has('shiftright') || this.keys.has('shift');

    if (!wasDown && (code === 'Space' || key === ' ') && this.cameraMode !== 'orbit') {
      this.triggerJump();
    }
    if (!wasDown && (code === 'KeyE' || key === 'e') && this.cameraMode !== 'orbit') {
      this.triggerNearbyInteract();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    for (const k of this.normalizeKey(e)) this.keys.delete(k);
    this.shiftHeld = e.shiftKey;
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.focusCanvas();
    if (this.paused) return;
    if (this.cameraMode !== 'orbit') {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.paused || !this.isDraggingLook || this.cameraMode === 'orbit') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.playerYaw -= dx * 0.0055;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * 0.0045, -0.88, 0.88);
  };

  private handlePointerUp = () => {
    this.isDraggingLook = false;
  };

  private handleClick = (e: MouseEvent) => {
    if (this.paused || this.cameraMode !== 'orbit') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this._pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._pointer, this.camera);
    const hits = this._raycaster.intersectObjects(this.clickableObjects, true);
    if (hits.length > 0) {
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur && !cur.userData.deviceId) cur = cur.parent;
      if (cur?.userData.deviceId) {
        this.callbacks.onDeviceClick(cur.userData.deviceId);
      }
    }
  };

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += dt;

      if (!this.paused) {
        this.updateAnimations(dt);
        if (this.cameraMode === 'orbit') {
          this.updateOrbitKeys(dt);
          this.orbit.update();
        } else {
          this.updatePlayer(dt);
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.scheduleAfterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private scheduleAfterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 8);
  }

  private updateAnimations(dt: number) {
    const devMap = new Map(this.snapshot.devices.map((d) => [d.id, d]));

    // Spinning ceiling fans
    for (const f of this.animatedFans) {
      const dev = devMap.get(f.deviceId);
      if (dev?.isOn) {
        const speed = 2.6 + (dev.speed ?? 1) * 2.1;
        f.angle += dt * speed;
        f.blades.rotation.y = f.angle;
      }
    }

    // Motorized sliding curtains
    for (const c of this.animatedCurtains) {
      const dev = devMap.get(c.deviceId);
      const targetOpen = dev ? (dev.level ?? (dev.isOn ? 100 : 0)) / 100 : 0.7;
      c.currentOpen = THREE.MathUtils.damp(c.currentOpen, targetOpen, 4.5, dt);
      const panelScaleX = Math.max(0.14, 1 - c.currentOpen * 0.82);
      const edge = c.baseWidth / 2;
      const curW = (c.baseWidth / 2) * panelScaleX;
      c.leftPanel.scale.x = panelScaleX;
      c.leftPanel.position.x = -edge + curW / 2;
      c.rightPanel.scale.x = panelScaleX;
      c.rightPanel.position.x = edge - curW / 2;
    }

    // Hinged doors
    for (const d of this.animatedDoors) {
      const dev = devMap.get(d.deviceId);
      const target = dev?.isOn ? d.openAngle : 0;
      d.currentAngle = THREE.MathUtils.damp(d.currentAngle, target, 5.5, dt);
      d.pivot.rotation.y = d.currentAngle;
    }

    // Overhead rolling garage door
    const garageDev = devMap.get('gar_door');
    const targetGarage = garageDev?.isOn ? 1 : 0;
    this.garageDoorOpen = THREE.MathUtils.damp(this.garageDoorOpen, targetGarage, 3.6, dt);
    if (this.garageDoorMesh) {
      this.garageDoorMesh.position.y = 1.55 + this.garageDoorOpen * 2.85;
      this.garageDoorMesh.scale.y = Math.max(0.08, 1 - this.garageDoorOpen * 0.85);
    }

    // Smart fridge doors & kitchen cabinets
    const fridgeTarget = this.snapshot.living.fridgeOpen ? 1.35 : 0;
    if (this.fridgeDoorLeft && this.fridgeDoorRight) {
      this.fridgeDoorLeft.rotation.y = THREE.MathUtils.damp(this.fridgeDoorLeft.rotation.y, -fridgeTarget, 6, dt);
      this.fridgeDoorRight.rotation.y = THREE.MathUtils.damp(this.fridgeDoorRight.rotation.y, fridgeTarget, 6, dt);
    }
    const cabTarget = this.snapshot.living.cabinetOpen ? -1.1 : 0;
    for (const cd of this.cabinetDoors) {
      cd.rotation.y = THREE.MathUtils.damp(cd.rotation.y, cabTarget, 6, dt);
    }

    // Subtle rain animation
    if (this.rainPoints.visible) {
      const attr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 22;
        if (y < 0) y = 26;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }

    // Gentle breeze sway on garden trees
    const wind = this.snapshot.environment.windStrength || 0.3;
    this.treeGroups.forEach((tree, i) => {
      tree.rotation.z = Math.sin(this.elapsed * 1.1 + i) * 0.025 * wind;
    });

    // Subtle pool shimmer
    if (this.poolWaterMesh) {
      this.poolWaterMesh.position.y = 0.17 + Math.sin(this.elapsed * 1.8) * 0.015;
    }
  }

  private isDown(...candidates: string[]): boolean {
    for (const c of candidates) {
      if (this.keys.has(c)) return true;
    }
    return false;
  }

  private updateOrbitKeys(dt: number) {
    let moveFwd = 0;
    let moveSide = 0;
    let moveUp = 0;
    if (this.isDown('keyw', 'w', 'arrowup')) moveFwd += 1;
    if (this.isDown('keys', 's', 'arrowdown')) moveFwd -= 1;
    if (this.isDown('keyd', 'd', 'arrowright')) moveSide += 1;
    if (this.isDown('keya', 'a', 'arrowleft')) moveSide -= 1;
    if (this.isDown('keye', 'e')) moveUp += 1;
    if (this.isDown('keyq', 'q')) moveUp -= 1;
    if (moveFwd === 0 && moveSide === 0 && moveUp === 0) return;

    const speed = (this.shiftHeld ? 22 : 12) * dt;
    this.camera.getWorldDirection(this._vecA);
    this._vecA.y = 0;
    if (this._vecA.lengthSq() > 0.0001) this._vecA.normalize();
    this._vecB.set(-this._vecA.z, 0, this._vecA.x);

    const dx = (this._vecA.x * moveFwd + this._vecB.x * moveSide) * speed;
    const dz = (this._vecA.z * moveFwd + this._vecB.z * moveSide) * speed;
    const dy = moveUp * speed * 0.7;

    this.camera.position.x += dx;
    this.camera.position.z += dz;
    this.camera.position.y = Math.max(1.5, this.camera.position.y + dy);
    this.orbit.target.x += dx;
    this.orbit.target.z += dz;
    this.orbit.target.y = Math.max(0.2, this.orbit.target.y + dy);
  }

  private updatePlayer(dt: number) {
    let moveFwd = this.mobileInput.moveZ;
    let moveSide = this.mobileInput.moveX;
    if (this.isDown('keyw', 'w', 'arrowup')) moveFwd += 1;
    if (this.isDown('keys', 's', 'arrowdown')) moveFwd -= 1;
    if (this.isDown('keyd', 'd')) moveSide += 1;
    if (this.isDown('keya', 'a')) moveSide -= 1;

    // Smooth keyboard turning for laptop trackpads & arrow-key navigation
    const turnSpeed = 2.0;
    if (this.isDown('arrowleft', 'keyq', 'q')) this.playerYaw += turnSpeed * dt;
    if (this.isDown('arrowright')) this.playerYaw -= turnSpeed * dt;

    const running =
      this.shiftHeld ||
      this.isDown('shiftleft', 'shiftright', 'shift') ||
      this.mobileInput.run;
    const speed = running ? 8.8 : 4.8;

    const forward = this._vecA.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    const right = this._vecB.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

    let moving = false;
    if (Math.abs(moveFwd) > 0.01 || Math.abs(moveSide) > 0.01) {
      moving = true;
      if (this.snapshot.living.posture !== 'standing') {
        this.callbacks.onPostureAutoStand?.();
      }
      const len = Math.hypot(moveFwd, moveSide);
      const nf = len > 1 ? moveFwd / len : moveFwd;
      const ns = len > 1 ? moveSide / len : moveSide;
      const dx = (forward.x * nf + right.x * ns) * speed * dt;
      const dz = (forward.z * nf + right.z * ns) * speed * dt;
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + dx, -26, 26);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + dz, -18, 28);
    }

    // Floor & staircase height resolution
    let floorY = this.playerPos.y >= FLOOR_HEIGHT * 1.55 ? FLOOR_HEIGHT * 2 : this.playerPos.y >= FLOOR_HEIGHT * 0.55 ? FLOOR_HEIGHT : 0;
    for (const ramp of STAIR_RAMPS) {
      if (
        this.playerPos.x >= ramp.xMin &&
        this.playerPos.x <= ramp.xMax &&
        this.playerPos.z <= Math.max(ramp.zStart, ramp.zEnd) &&
        this.playerPos.z >= Math.min(ramp.zStart, ramp.zEnd)
      ) {
        const t = THREE.MathUtils.clamp(
          (this.playerPos.z - ramp.zStart) / (ramp.zEnd - ramp.zStart),
          0,
          1
        );
        floorY = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
        break;
      }
    }

    // Gravity
    this.playerVelY -= 14.5 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= floorY) {
      this.playerPos.y = floorY;
      this.playerVelY = 0;
      this.grounded = true;
    }

    // Update avatar transform & limb gait
    this.avatar.group.position.copy(this.playerPos);
    this.avatar.group.rotation.y = this.playerYaw + Math.PI;
    if (moving) {
      this.walkCycle += dt * (running ? 11 : 7);
      const swing = Math.sin(this.walkCycle) * 0.45;
      this.avatar.leftLeg.rotation.x = swing;
      this.avatar.rightLeg.rotation.x = -swing;
      this.avatar.leftArm.rotation.x = -swing * 0.8;
      this.avatar.rightArm.rotation.x = swing * 0.8;
    } else {
      this.avatar.leftLeg.rotation.x *= 0.8;
      this.avatar.rightLeg.rotation.x *= 0.8;
      this.avatar.leftArm.rotation.x *= 0.8;
      this.avatar.rightArm.rotation.x *= 0.8;
    }

    // Position camera for 1st-person or damped 3rd-person
    if (this.cameraMode === 'first_person') {
      const eyeY =
        this.snapshot.living.posture === 'sitting_sofa' || this.snapshot.living.posture === 'sitting_outdoor'
          ? 1.15
          : this.snapshot.living.posture === 'lying_bed'
            ? 1.05
            : 1.66;
      this.camera.position.set(this.playerPos.x, this.playerPos.y + eyeY, this.playerPos.z);
      const lookX = this.playerPos.x - Math.sin(this.playerYaw) * Math.cos(this.playerPitch) * 6;
      const lookY = this.playerPos.y + eyeY + Math.sin(this.playerPitch) * 6;
      const lookZ = this.playerPos.z - Math.cos(this.playerYaw) * Math.cos(this.playerPitch) * 6;
      this.camera.lookAt(lookX, lookY, lookZ);
    } else {
      const camX = this.playerPos.x + Math.sin(this.playerYaw) * 4.8;
      const camZ = this.playerPos.z + Math.cos(this.playerYaw) * 4.8;
      const camY = this.playerPos.y + 2.75;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 7, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 7, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 7, dt);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);
    }

    // Detect current room
    const detected = detectRoomAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    if (detected.id !== this.currentRoomId) {
      this.currentRoomId = detected.id;
      this.callbacks.onRoomChange(detected.id, detected.name, detected.floorId);
    }

    // Find closest interactive anchor
    let closest: InteractiveAnchor | null = null;
    let bestDist = Infinity;
    for (const anchor of this.interactiveAnchors) {
      const d = this.playerPos.distanceTo(anchor.position);
      if (d < anchor.radius && d < bestDist) {
        bestDist = d;
        closest = anchor;
      }
    }
    if (closest) {
      if (this.activeNearby?.actionId !== closest.actionId) {
        this.activeNearby = { actionId: closest.actionId, label: closest.label, hint: 'Press E' };
        this.callbacks.onNearbyInteraction(this.activeNearby);
      }
    } else if (this.activeNearby !== null) {
      this.activeNearby = null;
      this.callbacks.onNearbyInteraction(null);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    window.removeEventListener('keyup', this.handleKeyUp, { capture: true });
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('click', this.handleClick);
    this.orbit.dispose();
    this.textures.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
