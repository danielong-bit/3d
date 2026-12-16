import {picture} from '../data/artBook';
import * as THREE from 'three';
import walkSheet from '../assets/walk.png';
import {releaseMaterials} from './proceduralTextures';
import { buildDiorama } from './dioramaLayerBuilder';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ZoneId, ZONE_BY_ID, WalkPortal } from '../data/worldMap';
import { WeatherMode } from '../store/gameStore';
import { HotspotDefinition, SCENE_HOTSPOTS, evaluateHotspotGate } from '../data/questsAndGates';
import {
  createBlackCatSprites,
  createLinXiaozhanSprites,
  createThreeStateNpcSprites,
  ThreeStateNpcSprites,
  SpriteDirection,
} from './pixelSprites';
import { CORE_NPCS, NpcProfile, computeNpcStage } from '../data/npcs';
import { createContactShadowTexture } from './proceduralTextures';
import { LingfoAssetLoader } from './assetLoader';
import { audioSynth } from './audioSynth';
import { ZoneSceneResult } from '../scenes/types';
import { buildArchwayZone } from '../scenes/zoneArchway';
import { buildStreetZone } from '../scenes/zoneStreet';
import { buildLinHouseZone } from '../scenes/zoneLinHouse';
import { buildPaperShopZone } from '../scenes/zonePaperShop';
import { buildSchoolZone } from '../scenes/zoneSchool';
import { buildMysteryHouseZone } from '../scenes/zoneMysteryHouse';
import { buildPierZone } from '../scenes/zonePier';
import { buildGraveyardZone } from '../scenes/zoneGraveyard';
import { buildTempleZone } from '../scenes/zoneTemple';
import {
  buildMahaviraHallZone,
  MahaviraBossVisualState,
  MahaviraZoneResult,
} from '../scenes/zoneMahaviraHall';

export interface EngineSnapshot {
  zoneId: ZoneId;
  pendingSpawn: { x: number; z: number } | null;
  weather: WeatherMode;
  isSpiritVision: boolean;
  isPaused: boolean;
  currentAct: number;
  bloodSeals: number;
  templeStage: number;
  inventoryIds: string[];
  schoolIronGateUnlocked: boolean;
  templeCenserLit: boolean;
  oilLampRangeBonus: number;
  lampBoostActive: boolean;
  catBell?: boolean;
  lotus?: boolean;
  collectedWarmthIds?: string[];
  seenNpcStages?: Record<string, number[]>;
  claimedChoiceKeys?: string[];
}

export interface EngineCallbacks {
  onNearbyHotspotChange: (hotspot: HotspotDefinition | null, catAlert: boolean) => void;
  onNearbyPortalChange: (portal: WalkPortal | null) => void;
  onTriggerInteract: (hotspot: HotspotDefinition) => void;
  onTriggerPortal: (portal: WalkPortal) => void;
  onConsumePendingSpawn: () => void;
}

// Reusable math instances (zero GC in animation loop)
const _targetCamPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();
const _targetFogColor = new THREE.Color();
const _targetBgColor = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();

function detectSoftwareWebGL(): boolean {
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

export class TownEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private frameId = 0;
  private disposed = false;
  private environment: THREE.WebGLRenderTarget;
  private diorama?: ReturnType<typeof buildDiorama>;
  private fps = 0;
  private measuredAt = performance.now();
  private frames = 0;
  private petTime = 0;
  private petLight = new THREE.PointLight(0xffbf55,0,2.8);
  private glints = new THREE.Group();
  private actorImages: Partial<Record<'player'|'cat', THREE.Texture>> = {};
  private actorVersions = {player:0,cat:0};
  private actorScale = {player:1,cat:1};
  private actorOffset = {player:0,cat:0};
  private facingLeft = false;
  private quality:'high'|'low' = 'high';

  public getMetrics(){
    const {geometries,textures}=this.renderer.info.memory;
    return {geometries,textures,fps:this.fps};
  }

  public setQuality(quality:'high'|'low'){
    this.quality=quality;
    const high=quality==='high'&&!this.isSoftwareGl;
    this.renderer.shadowMap.enabled=high;
    this.sunLight.castShadow=high;
    this.weatherPoints.geometry.setDrawRange(0,quality==='high'?this.particleCount:220);
    this.handleResize();
  }

  public petCat(){
    this.petTime=.95;
    this.facingLeft=this.catGroup.position.x<this.playerGroup.position.x;
    this.playerDir=this.facingLeft?'left':'right';
  }

  public previewAsset(kind:'player'|'cat'|'ground'|'facade',url:string,scale=1,offsetY=0){
    const size=THREE.MathUtils.clamp(scale,.1,5);
    if(kind==='ground'||kind==='facade'){
      this.diorama?.preview(kind,url,size,offsetY);
      return;
    }
    if(!url)url=picture(kind==='cat'?'sprites/black_cat':'sprites/lin_walk');
    const serial=++this.actorVersions[kind];
    this.actorScale[kind]=size;
    this.actorOffset[kind]=offsetY;
    if(!url&&kind==='cat'){
      this.actorImages.cat?.dispose();
      delete this.actorImages.cat;
      return;
    }
    new THREE.TextureLoader().load(url||walkSheet,t=>{
      if(this.disposed||serial!==this.actorVersions[kind]){t.dispose();return}
      t.colorSpace=THREE.SRGBColorSpace;
      t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
      this.actorImages[kind]?.dispose();
      this.actorImages[kind]=t;
    });
  }

  private onBlur=()=>this.keys.clear();

  private releaseZone(){
    if(!this.activeZone)return;
    const scene=this.activeZone;
    this.scene.remove(scene.group);
    this.diorama?.dispose();
    this.diorama=undefined;
    const textures=new Set<THREE.Texture>();
    scene.group.traverse(o=>{
      if(o instanceof THREE.InstancedMesh)o.dispose();
      if(!(o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points))return;
      const materials=Array.isArray(o.material)?o.material:[o.material];
      for(const m of materials){
        for(const v of Object.values(m))if(v instanceof THREE.Texture&&v!==this.contactShadowTex&&!v.userData.shared)textures.add(v);
        if(this.mahaviraZone||o instanceof THREE.Sprite||o instanceof THREE.Points)m.dispose();
      }
      if((this.mahaviraZone||o instanceof THREE.Points)&&!(o instanceof THREE.Sprite))o.geometry.dispose();
    });
    scene.dispose();
    textures.forEach(tex=>tex.dispose());
    this.activeZone=null;
  }

  // Lighting & Atmosphere
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private fog: THREE.Fog;

  // Weather Particles (Rain / Floating Black Ash)
  private weatherPoints: THREE.Points;
  private weatherMat: THREE.PointsMaterial;
  private particlePositions: Float32Array;
  private particleCount = 750;

  // Player (林小盏) & Oil Lamp PointLight + Black Cat (黑猫)
  private playerGroup: THREE.Group;
  // Restore only texels hidden by geometry. Keep ordinary depth testing elsewhere.
  private occlusionPasses: [THREE.Sprite,THREE.Sprite][]=[];
  private protectSprite(source:THREE.Sprite){
    const ghost=new THREE.Sprite(new THREE.SpriteMaterial({
      transparent:true, depthWrite:false, depthFunc:THREE.GreaterDepth,
      alphaTest:.06, opacity:.83, fog:false, toneMapped:false
    }));
    source.renderOrder=900;
    ghost.renderOrder=899;
    source.parent!.add(ghost);
    this.occlusionPasses.push([source,ghost]);
  }
  private playerSprite: THREE.Sprite;
  private playerShadow: THREE.Mesh;
  private oilLampLight: THREE.PointLight;
  private linFrames = createLinXiaozhanSprites();
  private playerDir: SpriteDirection = 'front';
  private walkAnimTimer = 0;
  private stepAudioTimer = 0;

  private catGroup: THREE.Group;
  private catSprite: THREE.Sprite;
  private catShadow: THREE.Mesh;
  private catFrames = createBlackCatSprites();
  private catFacing: 'left' | 'right' = 'right';
  private catAlert = false;
  private dynamicPetResources: Array<{dispose:()=>void}>;

  private contactShadowTex = createContactShadowTexture();
  public assetLoader = new LingfoAssetLoader();

  // Active Zone
  private activeZone: ZoneSceneResult | null = null;
  private mahaviraZone: MahaviraZoneResult | null = null;
  private activeHotspots: HotspotDefinition[] = [];
  private activePortals: WalkPortal[] = [];
  private nearestHotspot: HotspotDefinition | null = null;
  private nearestPortal: WalkPortal | null = null;

  // Dynamic 3-State Core NPCs & 10 Glowing Warmth Firefly Props for Active Zone
  private dynamicOverlayGroup: THREE.Group | null = null;
  private dynamicNpcs: {
    profile: NpcProfile;
    sprite: THREE.Sprite;
    textures: ThreeStateNpcSprites;
    baseY: number;
    baseX: number;
  }[] = [];
  private warmthMotes: {
    mesh: THREE.Mesh;
    centerX: number;
    centerY: number;
    centerZ: number;
    phase: number;
    radius: number;
  }[] = [];
  private dynamicDisposables: { dispose: () => void }[] = [];

  // Input & Snapshot
  private keys = new Set<string>();
  private snapshot: EngineSnapshot;
  private callbacks: EngineCallbacks;

  constructor(
    container: HTMLElement,
    initialSnapshot: EngineSnapshot,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.snapshot = { ...initialSnapshot };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc5b8a4);
    this.fog = new THREE.Fog(0x435b6b,6,31);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room=new RoomEnvironment();
    this.environment=pmrem.fromScene(room,0.04);
    this.scene.environment=this.environment.texture;
    this.scene.environmentIntensity=.23;
    room.dispose();
    pmrem.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 140);
    this.camera.position.set(-5.5, 2.85, 9.6);

    this.hemiLight = new THREE.HemisphereLight(0xd9e4ef, 0x4c3d2d, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1b0, 1.9);
    this.sunLight.position.set(-11, 17, 5);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 60;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 18;
    this.sunLight.shadow.camera.bottom = -18;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x7c97b0, 0.42);
    this.fillLight.position.set(-10, 7, 8);
    this.scene.add(this.fillLight);

    // Rain / Falling Black Ash Particles
    this.particlePositions = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      this.particlePositions[i * 3] = (Math.random() - 0.5) * 32;
      this.particlePositions[i * 3 + 1] = Math.random() * 14;
      this.particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xbdd0db,
      size: 0.032,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(pGeo, this.weatherMat);
    this.weatherPoints.frustumCulled = false;
    this.weatherPoints.visible = initialSnapshot.weather !== 'sunny';
    this.scene.add(this.weatherPoints);

    // Player (林小盏) + Contact Shadow + Oil Lamp PointLight
    this.playerGroup = new THREE.Group();
    const playerMat = new THREE.SpriteMaterial({
      map: this.linFrames.front[0],
      transparent: true,
      alphaTest: 0.1,
    });
    this.playerSprite = new THREE.Sprite(playerMat);
    this.playerSprite.scale.set(1.22, 1.84, 1);
    this.playerSprite.position.y = 0.92;
    this.playerGroup.add(this.playerSprite);

    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.56),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.y = 0.03;
    this.playerGroup.add(this.playerShadow);

    this.oilLampLight = new THREE.PointLight(0xffb454, 3.6, 11.5, 1.65);
    this.oilLampLight.position.set(0.35, 1.12, 0.45);
    this.playerGroup.add(this.oilLampLight);
    this.scene.add(this.playerGroup);

    // Companion Black Cat
    this.catGroup = new THREE.Group();
    const catMat = new THREE.SpriteMaterial({
      map: this.catFrames.right[0],
      transparent: true,
      alphaTest: 0.1,
    });
    catMat.toneMapped=false;
    this.catSprite = new THREE.Sprite(catMat);
    this.catSprite.scale.set(0.76, 0.64, 1);
    this.catSprite.position.y = 0.32;
    this.catGroup.add(this.catSprite);
    this.protectSprite(this.playerSprite);this.protectSprite(this.catSprite);

    this.catShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.34),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      })
    );
    this.catShadow.rotation.x = -Math.PI / 2;
    this.catShadow.position.y = 0.025;
    this.catGroup.add(this.catShadow);
    this.scene.add(this.catGroup);
    this.catGroup.add(this.glints,this.petLight);
    this.petLight.position.y=.55;
    const mote=new THREE.OctahedronGeometry(.028);
    const gold=new THREE.MeshBasicMaterial({color:0xffda77});
    this.dynamicPetResources=[mote,gold];
    for(let i=0;i<12;i++)this.glints.add(new THREE.Mesh(mote,gold));
    this.previewAsset('player',picture('sprites/lin_walk',walkSheet));
    if(picture('sprites/black_cat'))this.previewAsset('cat',picture('sprites/black_cat'));
    if(!('lingfoArt' in globalThis)){
      for(const kind of ['player','cat'] as const){
        if(picture(kind==='cat'?'sprites/black_cat':'sprites/lin_walk'))continue;
        const image=new Image();
        image.onload=()=>this.previewAsset(kind,image.src);
        image.src='./assets/sprites/'+(kind==='cat'?'black_cat':'lin_walk')+'.png';
      }
    }
    window.addEventListener('blur',this.onBlur);

    this.loadZone(initialSnapshot.zoneId, initialSnapshot.pendingSpawn);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  public syncSnapshot(next: EngineSnapshot) {
    const zoneChanged = next.zoneId !== this.snapshot.zoneId;
    const visionChanged = next.isSpiritVision !== this.snapshot.isSpiritVision;
    const weatherChanged = next.weather !== this.snapshot.weather;
    const stageStateChanged =
      visionChanged ||
      next.bloodSeals !== this.snapshot.bloodSeals ||
      next.currentAct !== this.snapshot.currentAct;

    this.snapshot = { ...next };

    if (zoneChanged || next.pendingSpawn) {
      this.loadZone(next.zoneId, next.pendingSpawn);
      if (next.pendingSpawn) {
        this.callbacks.onConsumePendingSpawn();
      }
    }
    if (stageStateChanged) {
      this.applySpiritObjectsVisibility(next.isSpiritVision);
    }
    if (visionChanged) {
      audioSynth.playSpiritToggle(next.isSpiritVision);
    }
    if (weatherChanged) {
      this.weatherPoints.visible = next.weather !== 'sunny';
      if (next.weather === 'ash') {
        this.weatherMat.color.setHex(0x282428);
        this.weatherMat.size = 0.14;
        this.weatherMat.opacity = 0.78;
      } else {
        this.weatherMat.color.setHex(0xbdd0db);
        this.weatherMat.size = 0.032;
        this.weatherMat.opacity = 0.58;
      }
      audioSynth.setRainAmbience(next.weather === 'rain');
    }
    if (next.isPaused) {
      this.keys.clear();
    }
  }

  public triggerInteractionFromUI() {
    if (this.nearestHotspot) {
      this.callbacks.onTriggerInteract(this.nearestHotspot);
    } else if (this.nearestPortal) {
      this.callbacks.onTriggerPortal(this.nearestPortal);
    }
  }

  public getPlayerPosition(): { x: number; z: number } {
    return {
      x: this.playerGroup.position.x,
      z: this.playerGroup.position.z,
    };
  }

  public syncMahaviraBoss(visual: MahaviraBossVisualState) {
    if (!this.mahaviraZone) return;
    this.mahaviraZone.syncBossVisuals(
      visual,
      this.playerGroup.position.x,
      this.playerGroup.position.z,
      this.oilLampLight.intensity > 0.5
    );
  }

  private loadZone(zoneId: ZoneId, customSpawn: { x: number; z: number } | null) {
    this.releaseZone();

    const buildCtx = {
      maxAnisotropy: this.maxAnisotropy,
      isSoftwareGl: this.isSoftwareGl,
      assetLoader: this.assetLoader,
      contactShadowTex: this.contactShadowTex,
    };

    this.mahaviraZone = null;
    switch (zoneId) {
      case 'zone_9_archway':
        this.activeZone = buildArchwayZone(buildCtx);
        break;
      case 'zone_5_lin_house':
        this.activeZone = buildLinHouseZone(buildCtx);
        break;
      case 'zone_6_paper_shop':
        this.activeZone = buildPaperShopZone(buildCtx);
        break;
      case 'zone_3_school':
        this.activeZone = buildSchoolZone(buildCtx);
        break;
      case 'zone_4_mystery_house':
        this.activeZone = buildMysteryHouseZone(buildCtx);
        break;
      case 'zone_7_pier':
        this.activeZone = buildPierZone(buildCtx);
        break;
      case 'zone_8_graveyard':
        this.activeZone = buildGraveyardZone(buildCtx);
        break;
      case 'zone_2_temple':
        this.activeZone = buildTempleZone(buildCtx);
        break;
      case 'zone_2_mahavira_hall': {
        const hall = buildMahaviraHallZone(buildCtx);
        this.mahaviraZone = hall;
        this.activeZone = hall;
        break;
      }
      case 'zone_1_street':
      default:
        this.activeZone = buildStreetZone(buildCtx);
        break;
    }

    if(!this.mahaviraZone)this.diorama=buildDiorama(this.activeZone,zoneId);
    this.scene.add(this.activeZone.group);
    this.activeHotspots = SCENE_HOTSPOTS.filter((h) => h.zoneId === zoneId);
    this.activePortals = ZONE_BY_ID[zoneId]?.portals ?? [];

    // Populate 3-state pixel NPCs & glowing warmth memory props for this zone
    this.populateDynamicZoneProps(zoneId);

    const spawn = customSpawn ?? ZONE_BY_ID[zoneId]?.spawn ?? { x: 0, z: 1.5 };
    const clampedX = THREE.MathUtils.clamp(
      spawn.x,
      this.activeZone.bounds.minX,
      this.activeZone.bounds.maxX
    );
    const clampedZ = THREE.MathUtils.clamp(
      spawn.z,
      this.activeZone.bounds.minZ,
      this.activeZone.bounds.maxZ
    );
    const gy = this.activeZone.getGroundHeight(clampedX, clampedZ);
    this.playerGroup.position.set(clampedX, gy, clampedZ);
    this.catGroup.position.set(
      THREE.MathUtils.clamp(clampedX - 1.15, this.activeZone.bounds.minX, this.activeZone.bounds.maxX),
      gy,
      THREE.MathUtils.clamp(clampedZ + 0.3, this.activeZone.bounds.minZ, this.activeZone.bounds.maxZ)
    );

    this.camera.position.set(clampedX, gy + 2.85, clampedZ + 8.1);
    this.camera.lookAt(clampedX, gy + 1.45, clampedZ - 1.5);

    this.applySpiritObjectsVisibility(this.snapshot.isSpiritVision);
    this.nearestHotspot = null;
    this.nearestPortal = null;
    this.callbacks.onNearbyHotspotChange(null, false);
    this.callbacks.onNearbyPortalChange(null);
  }

  private clearDynamicZoneProps() {
    if (this.dynamicOverlayGroup) {
      this.scene.remove(this.dynamicOverlayGroup);
      this.dynamicOverlayGroup = null;
    }
    this.dynamicNpcs.forEach((n) => n.textures.dispose());
    this.dynamicNpcs = [];
    this.warmthMotes = [];
    this.dynamicDisposables.forEach((d) => d.dispose());
    this.dynamicDisposables = [];
  }

  private populateDynamicZoneProps(zoneId: ZoneId) {
    this.clearDynamicZoneProps();
    if (!this.activeZone) return;

    const overlay = new THREE.Group();
    this.dynamicOverlayGroup = overlay;

    // 1. Spawn all 3-state pixel NPCs assigned to this zone
    const zoneNpcs = CORE_NPCS.filter((n) => n.zoneId === zoneId);
    const shadowGeo = new THREE.PlaneGeometry(1.15, 0.56);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    this.dynamicDisposables.push(shadowGeo, shadowMat);

    zoneNpcs.forEach((profile) => {
      const textures = createThreeStateNpcSprites(profile.spriteArchetype);
      const gy = this.activeZone!.getGroundHeight(profile.x, profile.z);
      const spriteMat = new THREE.SpriteMaterial({
        map: textures.stage0,
        transparent: true,
        alphaTest: 0.1,
      });
      this.dynamicDisposables.push(spriteMat);

      const sprite = new THREE.Sprite(spriteMat);
      const scaleW = profile.spriteArchetype === 'school_pair' ? 1.52 : 1.26;
      sprite.scale.set(scaleW, 1.9, 1);
      sprite.position.set(profile.x, gy + 0.95, profile.z);
      overlay.add(sprite);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(profile.x, gy + 0.03, profile.z);
      overlay.add(shadow);

      this.dynamicNpcs.push({
        profile,
        sprite,
        textures,
        baseY: gy + 0.95,
        baseX: profile.x,
      });
    });

    // 2. Spawn glowing Warmth Memory props (warm-gold & blue-white firefly glow)
    const warmthSpots = this.activeHotspots.filter((h) => h.kind === 'warmth');
    const pedestalGeo = new THREE.BoxGeometry(0.46, 0.34, 0.36);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x4b3a2b,
      roughness: 0.85,
      emissive: 0x5c3e1b,
      emissiveIntensity: 0.35,
    });
    const moteGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const goldMoteMat = new THREE.MeshBasicMaterial({ color: 0xffdf8e });
    const paleMoteMat = new THREE.MeshBasicMaterial({ color: 0xc9f2f0 });
    this.dynamicDisposables.push(pedestalGeo, pedestalMat, moteGeo, goldMoteMat, paleMoteMat);

    warmthSpots.forEach((spot, sIdx) => {
      const gy = this.activeZone!.getGroundHeight(spot.x, spot.z);

      // Subtle grounded folklore relic pedestal
      const prop = new THREE.Mesh(pedestalGeo, pedestalMat);
      prop.position.set(spot.x, gy + 0.17, spot.z);
      prop.rotation.y = 0.25 + sIdx * 0.4;
      overlay.add(prop);

      // 3 gently orbiting warm-gold / cyan-white firefly motes
      for (let m = 0; m < 3; m++) {
        const mesh = new THREE.Mesh(moteGeo, m === 2 ? paleMoteMat : goldMoteMat);
        const cy = gy + 0.62 + m * 0.28;
        mesh.position.set(spot.x, cy, spot.z);
        overlay.add(mesh);
        this.warmthMotes.push({
          mesh,
          centerX: spot.x,
          centerY: cy,
          centerZ: spot.z,
          phase: sIdx * 1.7 + m * 2.1,
          radius: 0.26 + m * 0.08,
        });
      }
    });

    this.scene.add(overlay);
  }

  private applySpiritObjectsVisibility(isSpirit: boolean) {
    if (!this.activeZone) return;
    this.activeZone.spiritOnlyObjects.forEach((obj) => {
      obj.visible = isSpirit;
    });
    this.activeZone.npcBillboards.forEach((npc) => {
      (npc.sprite.material as THREE.SpriteMaterial).map = isSpirit ? npc.spiritTex : npc.surfaceTex;
      (npc.sprite.material as THREE.SpriteMaterial).needsUpdate = true;
    });

    // Update all 3-state core NPC sprites dynamically
    this.dynamicNpcs.forEach((npc) => {
      const stage = computeNpcStage(npc.profile, {
        isSpiritVision: isSpirit,
        bloodSeals: this.snapshot.bloodSeals,
        currentAct: this.snapshot.currentAct,
      });
      const tex =
        stage === 2 ? npc.textures.stage2 : stage === 1 ? npc.textures.stage1 : npc.textures.stage0;
      const mat = npc.sprite.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
    });
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.isSoftwareGl||this.quality==='low'?1:Math.min(window.devicePixelRatio,2));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if(this.snapshot.isPaused||e.defaultPrevented)return;
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      this.keys.add(code);
    }

    if ((code === 'KeyE' || code === 'Space') && !this.snapshot.isPaused && !e.repeat) {
      if (this.nearestHotspot) {
        e.preventDefault();
        this.callbacks.onTriggerInteract(this.nearestHotspot);
      } else if (this.nearestPortal) {
        e.preventDefault();
        this.callbacks.onTriggerPortal(this.nearestPortal);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private updatePlayerAndCat(delta: number, elapsed: number) {
    if (!this.activeZone) return;

    let vx = 0;
    let vz = 0;
    this.petTime=Math.max(0,this.petTime-delta);
    if (!this.snapshot.isPaused&&this.petTime<=0) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vx += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vz += 1;
    }

    const isMoving = vx !== 0 || vz !== 0;
    const isRunning = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = isRunning ? 5.3 : 3.45;

    if (isMoving) {
      const len = Math.hypot(vx, vz);
      vx /= len;
      vz /= len;

      const { bounds } = this.activeZone;
      this.playerGroup.position.x = THREE.MathUtils.clamp(
        this.playerGroup.position.x + vx * speed * delta,
        bounds.minX,
        bounds.maxX
      );
      this.playerGroup.position.z = THREE.MathUtils.clamp(
        this.playerGroup.position.z + vz * speed * 0.78 * delta,
        bounds.minZ,
        bounds.maxZ
      );

      if (Math.abs(vx) >= Math.abs(vz)) {
        this.facingLeft=vx<0;
        this.playerDir = vx > 0 ? 'right' : 'left';
      } else {
        this.playerDir = vz > 0 ? 'front' : 'back';
      }

      this.walkAnimTimer += delta * (isRunning ? 15 : 11);
      this.stepAudioTimer += delta * (isRunning ? 1.45 : 1);
      if (this.stepAudioTimer > 0.36) {
        this.stepAudioTimer = 0;
        audioSynth.playStep();
      }
    } else {
      this.walkAnimTimer = 0;
    }

    this.activeZone.constrain?.(this.playerGroup.position);
    const targetPlayerY = this.activeZone.getGroundHeight(
      this.playerGroup.position.x,
      this.playerGroup.position.z
    );
    this.playerGroup.position.y = THREE.MathUtils.damp(
      this.playerGroup.position.y,
      targetPlayerY,
      14,
      delta
    );

    const frameIndex = isMoving ? Math.floor(this.walkAnimTimer) % 4 : 0;
    const pMat = this.playerSprite.material as THREE.SpriteMaterial;
    const sheet=this.actorImages.player;
    const targetTex=sheet??this.linFrames[this.playerDir][frameIndex];
    const bend=Math.sin(this.petTime/.95*Math.PI);
    const facing=this.facingLeft?-1:1;
    if(sheet){
      const cols=(sheet.image as HTMLImageElement).width/(sheet.image as HTMLImageElement).height>6?8:1;
      const step=isMoving?Math.floor(this.walkAnimTimer)%cols:Math.min(cols-1,2);
      sheet.repeat.x=facing/cols;
      sheet.offset.x=(step+(this.facingLeft?1:0))/cols;
      const h=2.22*this.actorScale.player;
      this.playerSprite.scale.set(h*(sheet.image as HTMLImageElement).width/(sheet.image as HTMLImageElement).height/cols,h,1);
      this.playerSprite.center.set(.5,.055);
      this.playerSprite.position.y=this.actorOffset.player+.009*Math.sin(elapsed*2.6)-.04*bend;
      pMat.rotation=-facing*.32*bend;
      pMat.toneMapped=false;
    }
    if (pMat.map !== targetTex) {
      pMat.map = targetTex;
      pMat.needsUpdate = true;
    }

    const lampOffsetX = this.playerDir === 'left' ? -0.42 : 0.42;
    this.oilLampLight.position.x = THREE.MathUtils.damp(
      this.oilLampLight.position.x,
      lampOffsetX,
      10,
      delta
    );
    const flicker = Math.sin(elapsed * 9.5) * 0.18 + Math.sin(elapsed * 17.3) * 0.08;
    const baseLampIntensity = this.snapshot.isSpiritVision
      ? 5.2
      : this.snapshot.weather !== 'sunny'
        ? 4.3
        : 2.5;
    const boostMult = this.snapshot.lampBoostActive ? 1.55 : 1.0;
    this.oilLampLight.intensity = baseLampIntensity * boostMult + flicker;
    const targetLampDist =
      9.0 + this.snapshot.oilLampRangeBonus + (this.snapshot.lampBoostActive ? 7.5 : 0);
    this.oilLampLight.distance = THREE.MathUtils.damp(
      this.oilLampLight.distance,
      targetLampDist,
      5,
      delta
    );

    // ====== Proximity Hotspot & Black Cat Sensing ======
    let closest: HotspotDefinition | null = null;
    let closestDist = Infinity;
    let nearAnomaly = this.snapshot.isSpiritVision;

    for (const h of this.activeHotspots) {
      const dist = Math.hypot(
        this.playerGroup.position.x - h.x,
        this.playerGroup.position.z - h.z
      );

      if (dist < h.interactRadius + (this.snapshot.catBell?3.6:1.4)) {
        const status = evaluateHotspotGate(h, {
          collectedWarmthIds:this.snapshot.collectedWarmthIds,
          seenNpcStages:this.snapshot.seenNpcStages,
          claimedChoiceKeys:this.snapshot.claimedChoiceKeys,
          currentAct: this.snapshot.currentAct,
          inventoryIds: this.snapshot.inventoryIds,
          schoolIronGateUnlocked: this.snapshot.schoolIronGateUnlocked,
          templeCenserLit: this.snapshot.templeCenserLit,
          bloodSeals: this.snapshot.bloodSeals,
        });
        if (
          status === 'SURFACE_LOCKED' ||
          h.kind === 'puzzle_gate' ||
          h.kind === 'boss_altar' ||
          h.id === 'street_vending_machine'
        ) {
          nearAnomaly = true;
        }
      }

      if (dist < h.interactRadius && dist < closestDist) {
        closest = h;
        closestDist = dist;
      }
    }

    if (closest?.id !== this.nearestHotspot?.id || nearAnomaly !== this.catAlert) {
      if (nearAnomaly && !this.catAlert) {
        audioSynth.playCatGrowl();
      }
      this.nearestHotspot = closest;
      this.catAlert = nearAnomaly;
      this.callbacks.onNearbyHotspotChange(closest, nearAnomaly);
    }

    // ====== Walkable Edge Portal Detection ======
    let closestPortal: WalkPortal | null = null;
    let closestPortalDist = Infinity;
    for (const p of this.activePortals) {
      if (p.requiresIronGate && !this.snapshot.schoolIronGateUnlocked) continue;
      const dist = Math.hypot(
        this.playerGroup.position.x - p.x,
        this.playerGroup.position.z - p.z
      );
      if (dist < p.radius && dist < closestPortalDist) {
        closestPortal = p;
        closestPortalDist = dist;
      }
    }

    if (closestPortal?.id !== this.nearestPortal?.id) {
      this.nearestPortal = closestPortal;
      this.callbacks.onNearbyPortalChange(closestPortal);
    }

    // ====== Black Cat Smart Follow AI ======
    const followOffsetX = this.petTime>0?facing*.65:-facing*1.15;
    this.petLight.intensity=3.2*bend;
    this.glints.visible=this.petTime>0;
    if(this.glints.visible)this.glints.children.forEach((m,i)=>{
      const theta=elapsed*2+i*2.4;
      m.position.set(.45*Math.sin(theta),.3+(1-this.petTime)*.7+.23*Math.cos(3*theta),.34*Math.cos(theta));
      m.scale.setScalar(bend*(1+.4*Math.sin(i+elapsed*8)));
    });
    const desiredCatX = THREE.MathUtils.clamp(
      this.playerGroup.position.x + followOffsetX,
      this.activeZone.bounds.minX,
      this.activeZone.bounds.maxX
    );
    const desiredCatZ = THREE.MathUtils.clamp(
      this.playerGroup.position.z + 0.35,
      this.activeZone.bounds.minZ,
      this.activeZone.bounds.maxZ
    );

    const catDx = desiredCatX - this.catGroup.position.x;
    const catDz = desiredCatZ - this.catGroup.position.z;
    const catDist = Math.hypot(catDx, catDz);

    if (catDist > 0.14) {
      this.catGroup.position.x = THREE.MathUtils.damp(
        this.catGroup.position.x,
        desiredCatX,
        4.2,
        delta
      );
      this.catGroup.position.z = THREE.MathUtils.damp(
        this.catGroup.position.z,
        desiredCatZ,
        4.2,
        delta
      );
      if (Math.abs(catDx) > 0.06) {
        this.catFacing = catDx > 0 ? 'right' : 'left';
      }
    }

    this.activeZone.constrain?.(this.catGroup.position);
    const catTargetY = this.activeZone.getGroundHeight(
      this.catGroup.position.x,
      this.catGroup.position.z
    );
    this.catGroup.position.y = THREE.MathUtils.damp(
      this.catGroup.position.y,
      catTargetY,
      12,
      delta
    );

    const cMat = this.catSprite.material as THREE.SpriteMaterial;
    let nextCatTex: THREE.Texture;
    if (this.catAlert) {
      nextCatTex =
        this.catFacing === 'right' ? this.catFrames.alertRight : this.catFrames.alertLeft;
    } else {
      const catStep = catDist > 0.25 ? Math.floor(elapsed * 10) % 4 : 0;
      nextCatTex =
        this.catFacing === 'right' ? this.catFrames.right[catStep] : this.catFrames.left[catStep];
    }
    const catTex=this.actorImages.cat;
    if(catTex){
      nextCatTex=catTex;
      catTex.repeat.x=this.catFacing==='left'?-1:1;
      catTex.offset.x=this.catFacing==='left'?1:0;
    }
    this.catSprite.scale.set(.76*this.actorScale.cat,.64*this.actorScale.cat,1);
    this.catSprite.position.y=.32*this.actorScale.cat+this.actorOffset.cat;
    if (cMat.map !== nextCatTex) {
      cMat.map = nextCatTex;
      cMat.needsUpdate = true;
    }

    // Smooth Low-Angle 2.5D Perspective Camera Follow
    const camX = THREE.MathUtils.clamp(
      this.playerGroup.position.x,
      this.activeZone.bounds.minX + 3.0,
      this.activeZone.bounds.maxX - 3.0
    );
    const camY = this.playerGroup.position.y + 2.75;
    const camZ = this.playerGroup.position.z + 8.05;
    _targetCamPos.set(camX, camY, camZ);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, 5.2, delta);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, 5.2, delta);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, 5.2, delta);

    _lookAtPos.set(
      this.camera.position.x * 0.85 + this.playerGroup.position.x * 0.15,
      this.playerGroup.position.y + 1.74,
      this.playerGroup.position.z - 1.35
    );
    this.camera.lookAt(_lookAtPos);
  }

  private updateAtmosphere(delta: number, elapsed: number) {
    const isSpirit = this.snapshot.isSpiritVision;
    const isRain = this.snapshot.weather === 'rain';
    const isAsh = this.snapshot.weather === 'ash';

    if (isSpirit) {
      _targetFogColor.setHex(0x160c10);
      _targetBgColor.setHex(0x12090c);
      _targetSunColor.setHex(0xc43931);
      _targetHemiSky.setHex(0x522128);
      _targetHemiGround.setHex(0x1a1216);
    } else if (isAsh) {
      _targetFogColor.setHex(0x312c2e);
      _targetBgColor.setHex(0x282326);
      _targetSunColor.setHex(0xb88f7a);
      _targetHemiSky.setHex(0x5c5357);
      _targetHemiGround.setHex(0x241d1c);
    } else if (isRain) {
      _targetFogColor.setHex(0x476478);
      _targetBgColor.setHex(0x31485d);
      _targetSunColor.setHex(0x90afcd);
      _targetHemiSky.setHex(0x7c93a3);
      _targetHemiGround.setHex(0x283238);
    } else {
      _targetFogColor.setHex(0xd4c3a8);
      _targetBgColor.setHex(0xc9b89c);
      _targetSunColor.setHex(0xffdfa6);
      _targetHemiSky.setHex(0xe5edf5);
      _targetHemiGround.setHex(0x5c4734);
    }

    const lerpAmt = 1 - Math.exp(-4.5 * delta);
    this.fog.color.lerp(_targetFogColor, lerpAmt);
    (this.scene.background as THREE.Color).lerp(_targetBgColor, lerpAmt);
    const fogEnd = isSpirit ? 20 : isAsh ? 22 : isRain ? 24 : 39;
    this.fog.far = THREE.MathUtils.damp(this.fog.far, fogEnd, 4.5, delta);
    this.scene.environmentIntensity = THREE.MathUtils.damp(this.scene.environmentIntensity, isSpirit ? .095 : isRain ? .18 : .36, 4.5, delta);

    this.sunLight.color.lerp(_targetSunColor, lerpAmt);
    const targetSunInt = isSpirit ? 0.65 : isAsh ? 0.72 : isRain ? 0.82 : 2.15;
    this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, targetSunInt, 4.5, delta);

    this.hemiLight.color.lerp(_targetHemiSky, lerpAmt);
    this.hemiLight.groundColor.lerp(_targetHemiGround, lerpAmt);
    const targetHemiInt = isSpirit ? 0.42 : isAsh ? 0.56 : isRain ? 0.68 : 0.85;
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, targetHemiInt, 4.5, delta);

    if (this.activeZone) {
      const targetRough = isRain ? 0.52 : 0.82;
      const targetMetal = isRain ? 0.12 : 0.04;
      for (const m of this.activeZone.wetMaterials) {
        m.roughness = THREE.MathUtils.damp(m.roughness, targetRough, 3.5, delta);
        m.metalness = THREE.MathUtils.damp(m.metalness, targetMetal, 3.5, delta);
      }

      for (const l of this.activeZone.lanterns) {
        l.pivot.rotation.z = Math.sin(elapsed * 1.6 + l.phase) * (isRain || isAsh ? 0.085 : 0.04);
        const colHex = isSpirit ? l.spiritColor : l.baseColor;
        l.glowMat.color.setHex(colHex);
        l.glowMat.emissive.setHex(colHex);
        l.glowMat.emissiveIntensity = isSpirit ? 1.85 : isRain || isAsh ? 1.45 : 0.95;
        if (l.light) {
          l.light.color.setHex(colHex);
          l.light.intensity = isSpirit ? 3.2 : isRain || isAsh ? 2.6 : 1.5;
        }
      }

      if (this.activeZone.update) {
        this.activeZone.update(elapsed, delta, isSpirit, isRain, this.snapshot.templeStage);
      }
    }

    // Animate glowing warmth firefly motes & 3-state NPC idle breathing / eldritch tremble
    for (const mote of this.warmthMotes) {
      const angle = elapsed * 1.45 + mote.phase;
      mote.mesh.position.set(
        mote.centerX + Math.cos(angle) * mote.radius,
        mote.centerY + Math.sin(elapsed * 2.1 + mote.phase) * 0.14,
        mote.centerZ + Math.sin(angle) * mote.radius
      );
    }

    for (const npc of this.dynamicNpcs) {
      const stage = computeNpcStage(npc.profile, {
        isSpiritVision: isSpirit,
        bloodSeals: this.snapshot.bloodSeals,
        currentAct: this.snapshot.currentAct,
      });
      if (stage === 2) {
        npc.sprite.position.y = npc.baseY + Math.sin(elapsed * 4.5 + npc.baseX) * 0.05;
        npc.sprite.position.x = npc.baseX + Math.sin(elapsed * 21 + npc.baseX) * 0.018;
      } else {
        npc.sprite.position.y = npc.baseY + Math.sin(elapsed * 1.8 + npc.baseX) * 0.025;
        npc.sprite.position.x = npc.baseX;
      }
    }

    // Rain / Floating Ash Particle Motion
    if (this.weatherPoints.visible) {
      const posAttr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const centerX = this.playerGroup.position.x;
      for (let i = 0; i < this.particleCount; i++) {
        const idx = i * 3;
        if (isAsh) {
          // Slow swirling black ash embers
          arr[idx] += Math.sin(elapsed * 1.4 + i) * delta * 0.65;
          arr[idx + 1] -= delta * 1.65;
        } else {
          // Diagonal Jiangnan fine rain
          arr[idx] -= delta * 1.4;
          arr[idx + 1] -= delta * 12.5;
        }
        if (arr[idx + 1] < -0.5) {
          arr[idx + 1] = 12.5 + Math.random() * 2;
          arr[idx] = centerX + (Math.random() - 0.5) * 28;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 1);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const delta = Math.min(0.06, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();

    this.updatePlayerAndCat(delta, elapsed);
    this.updateAtmosphere(delta, elapsed);
    this.diorama?.update(delta,elapsed,this.playerGroup.position,this.camera,!!this.snapshot.lotus,this.catGroup.position,this.snapshot.weather==='rain',this.snapshot.isSpiritVision);
    this.frames++;
    const now=performance.now();
    if(now-this.measuredAt>=750){
      this.fps=Math.round(1000*this.frames/(now-this.measuredAt));
      this.measuredAt=now;this.frames=0;
    }
    for(const [source,ghost] of this.occlusionPasses){
      ghost.position.copy(source.position);ghost.scale.copy(source.scale);ghost.center.copy(source.center);
      ghost.material.rotation=source.material.rotation;
      ghost.material.map=source.material.map;
      ghost.visible=source.visible;
    }
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    audioSynth.setRainAmbience(false);
    this.clearDynamicZoneProps();
    this.releaseZone();
    window.removeEventListener('blur',this.onBlur);
    this.dynamicPetResources.forEach(o=>o.dispose());
    this.environment.dispose();
    this.sunLight.shadow.dispose();
    this.actorImages.cat?.dispose();
    this.actorImages.player?.dispose();
    for(const item of [this.playerShadow,this.catShadow]){
      item.geometry.dispose();
      (item.material as THREE.Material).dispose();
    }
    for(const [,ghost] of this.occlusionPasses)ghost.material.dispose();
    this.playerSprite.material.dispose();this.catSprite.material.dispose();
    this.linFrames.dispose();
    this.catFrames.dispose();
    this.contactShadowTex.dispose();
    this.assetLoader.dispose();
    this.weatherPoints.geometry.dispose();
    this.weatherMat.dispose();
    releaseMaterials();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
