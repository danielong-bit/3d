import * as THREE from 'three';
import { picture } from '../data/artBook';
import { ZoneId, ZONE_BY_ID, WalkPortal } from '../data/worldMap';
import { HotspotDefinition, evaluateHotspotGate } from '../data/questsAndGates';
import { createBlackCatSprites } from './pixelSprites';
import { createContactShadowTexture, releaseMaterials } from './proceduralTextures';
import { LingfoAssetLoader } from './assetLoader';
import { audioSynth } from './audioSynth';
import { ZoneSceneResult, ZoneBuildContext } from '../scenes/types';
import { buildMahaviraHallZone, MahaviraBossVisualState, MahaviraZoneResult } from '../scenes/zoneMahaviraHall';
import { buildOpenWorldTown, EnvTextureSlot, OpenWorldResult } from '../scenes/openWorldTown';
import { isOutdoorZone, zoneLocalToWorld, OutdoorZoneId } from '../data/openWorld.data';
import { DynamicNpcEntry, EngineCallbacks, EngineSnapshot, HOTSPOTS_BY_ZONE, MOVE_KEYS, OPEN_WORLD_HOTSPOTS, PARTICLE_COUNT, WarmthMoteEntry, detectSoftwareWebGL } from './townEngine.constants';
import { applySpiritVisibility, buildDynamicZoneProps, createWeatherSystem, disposeZoneScene, initRendererAndLights, stepAtmosphereAndWeather } from './townEngine.utils';
import { ActorRuntimeState, createActorRigs, stepPlayerCatAndCamera } from './townEngine.actors';
import { LIN_WALK_SHEET_URL } from './chromaKey.utils';
import { ColliderDebugVisual, createColliderDebugVisual } from './PlayerPhysics';
import { PixelBillboardRig, loadAutoChromaSprite } from './SpriteAnimator';
import { PlayerSpriteController } from './PlayerSpriteController';
import { loadNormalizedLinSheet } from './SpriteSheetNormalizer';
import { OrbitCameraState, attachOrbitCameraListeners, createOrbitCameraState } from './orbitCamera.utils';

export type { EngineCallbacks, EngineSnapshot };

export class TownEngine {
  private container: HTMLElement; private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera; private clock = new THREE.Clock();
  private isSoftwareGl: boolean; private maxAnisotropy: number; private frameId = 0; private disposed = false;
  private environment: THREE.WebGLRenderTarget; private camState: OrbitCameraState = createOrbitCameraState();
  private detachOrbit: () => void; private fps = 0; private measuredAt = performance.now(); private frames = 0;
  private petLight = new THREE.PointLight(0xffbf55, 0, 2.8); private glints = new THREE.Group();
  private actorImages: Partial<Record<'cat', THREE.Texture>> = {};
  private customEnvTextures: Partial<Record<EnvTextureSlot, string>> = {};
  private actorVersions = { player: 0, cat: 0 }; private actorScale = { cat: 1 }; private actorOffset = { cat: 0 };
  private cancelPlayerSheetLoad: (() => void) | null = null;
  private quality: 'high' | 'low' = 'high'; private sunLight: THREE.DirectionalLight; private hemiLight: THREE.HemisphereLight; private fog: THREE.FogExp2;
  private weatherPoints: THREE.Points; private weatherMat: THREE.PointsMaterial;
  private playerGroup = new THREE.Group(); private playerSprite: PlayerSpriteController; private playerShadow: THREE.Mesh; private oilLampLight: THREE.PointLight;
  private catGroup = new THREE.Group(); private catRig: PixelBillboardRig; private catShadow: THREE.Mesh;
  private catFrames = createBlackCatSprites();
  private actorState: ActorRuntimeState = {
    petTime: 0, facingX: 0, facingZ: 1, playerDir: 'front', stepAudioTimer: 0, operaChimeTimer: 0,
    catFacing: 'right', catAlert: false, nearestHotspot: null, nearestPortal: null, lastOutdoorZone: 'zone_9_archway',
  };
  private dynamicPetResources: Array<{ dispose: () => void }>;
  private contactShadowTex = createContactShadowTexture(); public assetLoader = new LingfoAssetLoader();
  private activeZone: ZoneSceneResult | null = null; private openWorld: OpenWorldResult | null = null; private mahaviraZone: MahaviraZoneResult | null = null;
  private colliderDebug: ColliderDebugVisual | null = null; private showColliders = false;
  private activeHotspots: HotspotDefinition[] = []; private hotspotAnomalyFlag: boolean[] = []; private activePortals: WalkPortal[] = [];
  private dynamicOverlayGroup: THREE.Group | null = null; private dynamicNpcs: DynamicNpcEntry[] = [];
  private warmthMotes: WarmthMoteEntry[] = []; private dynamicDisposables: { dispose: () => void }[] = [];
  private keys = new Set<string>(); private snapshot: EngineSnapshot; private callbacks: EngineCallbacks;

  constructor(container: HTMLElement, initialSnapshot: EngineSnapshot, callbacks: EngineCallbacks) {
    this.container = container; this.snapshot = { ...initialSnapshot }; this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    const core = initRendererAndLights(container, this.scene, this.isSoftwareGl);
    this.renderer = core.renderer; this.maxAnisotropy = core.maxAnisotropy; this.fog = core.fog;
    this.environment = core.environment; this.camera = core.camera; this.hemiLight = core.hemiLight; this.sunLight = core.sunLight;
    const weather = createWeatherSystem(initialSnapshot.weather !== 'sunny');
    this.weatherPoints = weather.weatherPoints; this.weatherMat = weather.weatherMat; this.scene.add(this.weatherPoints);
    this.playerGroup.name = 'playerRoot'; this.playerGroup.rotation.set(0, 0, 0);
    this.petLight.castShadow = false;
    const rigs = createActorRigs(this.catFrames.right[0], this.contactShadowTex, this.playerGroup, this.catGroup, this.glints, this.petLight);
    this.playerSprite = rigs.playerSprite; this.playerShadow = rigs.playerShadow; this.oilLampLight = rigs.oilLampLight;
    this.catRig = rigs.catRig; this.catShadow = rigs.catShadow; this.dynamicPetResources = rigs.dynamicPetResources;
    this.scene.add(this.playerGroup, this.catGroup);
    this.detachOrbit = attachOrbitCameraListeners(this.renderer.domElement, this.camState, () => this.snapshot.isPaused);
    this.previewAsset('player', picture('sprites/lin_walk', LIN_WALK_SHEET_URL));
    if (picture('sprites/black_cat')) this.previewAsset('cat', picture('sprites/black_cat'));
    this.ensureSceneMode(initialSnapshot.zoneId, initialSnapshot.pendingSpawn, true);
    window.addEventListener('blur', this.onBlur); window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    if (!this.isSoftwareGl) this.renderer.compile(this.scene, this.camera);
    this.clock.start(); this.tick();
  }

  public getMetrics() { const { geometries, textures } = this.renderer.info.memory; return { geometries, textures, fps: this.fps }; }
  public getTelemetry() {
    const deg = ((THREE.MathUtils.radToDeg(this.camState.yaw) % 360) + 360) % 360;
    return { ...this.getMetrics(), x: this.playerGroup.position.x, y: this.playerGroup.position.y, z: this.playerGroup.position.z, yawDeg: Math.round(deg) };
  }
  public setQuality(q: 'high' | 'low') {
    this.quality = q; const hi = q === 'high' && !this.isSoftwareGl;
    this.renderer.shadowMap.enabled = hi; this.sunLight.castShadow = hi;
    this.weatherPoints.geometry.setDrawRange(0, q === 'high' ? PARTICLE_COUNT : 220); this.handleResize();
  }
  public setShowColliders(v: boolean) { this.showColliders = v; this.colliderDebug?.setVisible(v); }
  public setScenicBench(v: boolean) { this.camState.scenicMode = v; }
  public petCat() { this.actorState.petTime = 0.95; }
  public getPlayerPosition() { return { x: this.playerGroup.position.x, z: this.playerGroup.position.z }; }
  public triggerInteractionFromUI() {
    if (this.actorState.nearestHotspot) this.callbacks.onTriggerInteract(this.actorState.nearestHotspot);
    else if (this.actorState.nearestPortal) this.callbacks.onTriggerPortal(this.actorState.nearestPortal);
  }
  public syncMahaviraBoss(visual: MahaviraBossVisualState) { this.mahaviraZone?.syncBossVisuals(visual, this.playerGroup.position.x, this.playerGroup.position.z, this.oilLampLight.intensity > 0.5); }
  public teleportWorld(x: number, z: number) {
    if (!this.activeZone) return;
    const cx = THREE.MathUtils.clamp(x, this.activeZone.bounds.minX, this.activeZone.bounds.maxX);
    const cz = THREE.MathUtils.clamp(z, this.activeZone.bounds.minZ, this.activeZone.bounds.maxZ);
    const gy = this.activeZone.getGroundHeight(cx, cz);
    this.playerGroup.position.set(cx, gy, cz); this.catGroup.position.set(cx - 1.1, gy, cz + 0.5); this.camState.scenicMode = false;
  }
  public previewAsset(kind: 'player' | 'cat' | 'ground' | 'facade' | EnvTextureSlot, url: string, scale = 1, offsetY = 0) {
    if (kind.startsWith('sky_') || kind.startsWith('horizon_')) {
      const slot = kind as EnvTextureSlot;
      if (url) this.customEnvTextures[slot] = url; else delete this.customEnvTextures[slot];
      this.openWorld?.setEnvTexture(slot, url); return;
    }
    if (kind === 'ground' || kind === 'facade') return;
    const size = THREE.MathUtils.clamp(scale, 0.25, 3);
    if (kind === 'player') {
      this.playerSprite.setTransform(size, offsetY);
      const resolved = url || picture('sprites/lin_walk', LIN_WALK_SHEET_URL);
      if (this.playerSprite.hasAuthoritativeSheet() && this.playerSprite.getSourceUrl() === resolved) return;
      const serial = ++this.actorVersions.player; this.cancelPlayerSheetLoad?.();
      this.cancelPlayerSheetLoad = loadNormalizedLinSheet(resolved, (b) => { if (!this.disposed && serial === this.actorVersions.player) this.playerSprite.setNormalizedSheet(b); });
      return;
    }
    const resolvedCat = url || picture('sprites/black_cat', '');
    const serial = ++this.actorVersions.cat; this.actorScale.cat = size; this.actorOffset.cat = offsetY;
    if (!resolvedCat) { this.actorImages.cat?.dispose(); delete this.actorImages.cat; return; }
    loadAutoChromaSprite(resolvedCat, (t) => { if (this.disposed || serial !== this.actorVersions.cat) { t.dispose(); return; } this.actorImages.cat?.dispose(); this.actorImages.cat = t; });
  }
  private recomputeHotspotAnomalyCache() {
    const s = this.snapshot;
    this.hotspotAnomalyFlag = this.activeHotspots.map((h) => h.kind === 'puzzle_gate' || h.kind === 'boss_altar' || h.id === 'street_vending_machine' || evaluateHotspotGate(h, s) === 'SURFACE_LOCKED');
  }
  public syncSnapshot(next: EngineSnapshot) {
    const modeChanged = isOutdoorZone(this.snapshot.zoneId) !== isOutdoorZone(next.zoneId);
    const visionChanged = next.isSpiritVision !== this.snapshot.isSpiritVision, weatherChanged = next.weather !== this.snapshot.weather;
    const stageChanged = visionChanged || next.bloodSeals !== this.snapshot.bloodSeals || next.currentAct !== this.snapshot.currentAct;
    this.snapshot = { ...next };
    if (next.showColliders !== undefined && next.showColliders !== this.showColliders) this.setShowColliders(next.showColliders);
    if (modeChanged || next.pendingSpawn) { this.ensureSceneMode(next.zoneId, next.pendingSpawn, modeChanged); if (next.pendingSpawn) this.callbacks.onConsumePendingSpawn(); }
    else this.recomputeHotspotAnomalyCache();
    if (stageChanged && this.activeZone) applySpiritVisibility(this.activeZone, this.dynamicNpcs, this.snapshot);
    if (visionChanged) audioSynth.playSpiritToggle(next.isSpiritVision);
    if (weatherChanged) {
      this.weatherPoints.visible = next.weather !== 'sunny'; const ash = next.weather === 'ash';
      this.weatherMat.color.setHex(ash ? 0x282428 : 0xbdd0db); this.weatherMat.size = ash ? 0.14 : 0.04; this.weatherMat.opacity = ash ? 0.78 : 0.56;
      audioSynth.setRainAmbience(next.weather === 'rain');
    }
    if (next.isPaused) this.keys.clear();
  }

  private releaseActiveScene() {
    if (this.colliderDebug) { this.scene.remove(this.colliderDebug.group); this.colliderDebug.dispose(); this.colliderDebug = null; }
    if (this.dynamicOverlayGroup) { this.scene.remove(this.dynamicOverlayGroup); this.dynamicOverlayGroup = null; }
    this.dynamicNpcs.forEach((n) => n.textures.dispose()); this.dynamicNpcs = [];
    this.warmthMotes = []; this.dynamicDisposables.forEach((d) => d.dispose()); this.dynamicDisposables = [];
    if (this.activeZone) {
      this.scene.remove(this.activeZone.group);
      disposeZoneScene(this.activeZone, this.contactShadowTex, !!this.mahaviraZone);
      this.activeZone = null; this.openWorld = null; this.mahaviraZone = null;
    }
  }

  private ensureSceneMode(zoneId: ZoneId, customSpawn: { x: number; z: number } | null, forceRebuild: boolean) {
    const wantOutdoor = isOutdoorZone(zoneId);
    const needRebuild = forceRebuild || !this.activeZone || (wantOutdoor && !this.openWorld) || (!wantOutdoor && !this.mahaviraZone);
    if (needRebuild) {
      this.releaseActiveScene();
      const ctx: ZoneBuildContext = { maxAnisotropy: this.maxAnisotropy, isSoftwareGl: this.isSoftwareGl, assetLoader: this.assetLoader, contactShadowTex: this.contactShadowTex };
      if (wantOutdoor) {
        const ow = buildOpenWorldTown(ctx);
        for (const [slot, customUrl] of Object.entries(this.customEnvTextures)) {
          if (customUrl) ow.setEnvTexture(slot as EnvTextureSlot, customUrl);
        }
        this.openWorld = ow; this.activeZone = ow; this.mahaviraZone = null; this.activeHotspots = OPEN_WORLD_HOTSPOTS;
        this.activePortals = [{ id: 'portal_archway_fog', label: '浓雾归途（已封死）', x: -53.8, z: 35.0, radius: 2.8, targetZone: null, blockedMessage: '浓雾像墙一样堵住了回去的路。灯火探入三寸便被吞没，隐约听见镇中传来低沉的铜钟余响。' }];
        this.colliderDebug = createColliderDebugVisual(ow.colliders, ow.getGroundHeight);
        this.colliderDebug.setVisible(this.showColliders); this.scene.add(this.colliderDebug.group);
      } else {
        const mh = buildMahaviraHallZone(ctx);
        this.mahaviraZone = mh; this.activeZone = mh; this.openWorld = null;
        this.activeHotspots = HOTSPOTS_BY_ZONE.get(zoneId) ?? []; this.activePortals = ZONE_BY_ID[zoneId]?.portals ?? [];
      }
      this.scene.add(this.activeZone.group);
      const dyn = buildDynamicZoneProps(zoneId, this.activeZone, this.activeHotspots, this.contactShadowTex, wantOutdoor);
      this.dynamicOverlayGroup = dyn.overlay; this.dynamicNpcs = dyn.dynamicNpcs; this.warmthMotes = dyn.warmthMotes; this.dynamicDisposables = dyn.disposables;
      this.scene.add(dyn.overlay);
    }
    this.recomputeHotspotAnomalyCache();
    if (wantOutdoor) this.actorState.lastOutdoorZone = zoneId as OutdoorZoneId;
    if (needRebuild || customSpawn) {
      const defLocal = ZONE_BY_ID[zoneId]?.spawn ?? { x: 0, z: 1.5 };
      const target = customSpawn
        ? (wantOutdoor && Math.abs(customSpawn.x) <= 16 && Math.abs(customSpawn.z) <= 10 && zoneId !== 'zone_1_street' ? zoneLocalToWorld(zoneId, customSpawn.x, customSpawn.z) : customSpawn)
        : (wantOutdoor ? zoneLocalToWorld(zoneId, defLocal.x, defLocal.z) : defLocal);
      this.teleportWorld(target.x, target.z);
    }
    if (this.activeZone) applySpiritVisibility(this.activeZone, this.dynamicNpcs, this.snapshot);
    this.actorState.nearestHotspot = null; this.actorState.nearestPortal = null;
    this.callbacks.onNearbyHotspotChange(null, false); this.callbacks.onNearbyPortalChange(null);
  }
  private onBlur = () => this.keys.clear();
  private handleContextLost = (e: Event) => e.preventDefault();
  private handleKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth, h = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.isSoftwareGl || this.quality === 'low' ? 1 : Math.min(window.devicePixelRatio, 1.25));
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h);
  };
  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.snapshot.isPaused || e.defaultPrevented) return;
    if (MOVE_KEYS.has(e.code)) this.keys.add(e.code);
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      if (this.actorState.nearestHotspot) { e.preventDefault(); this.callbacks.onTriggerInteract(this.actorState.nearestHotspot); }
      else if (this.actorState.nearestPortal) { e.preventDefault(); this.callbacks.onTriggerPortal(this.actorState.nearestPortal); }
    }
  };
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    const poll = () => {
      if (this.disposed) { if (sync) gl.deleteSync(sync); return; }
      if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else { if (sync) gl.deleteSync(sync); this.frameId = window.setTimeout(cb, 80); }
    };
    this.frameId = window.setTimeout(poll, 5);
  }
  private tick = () => {
    if (this.disposed) return;
    const delta = Math.min(0.05, this.clock.getDelta()), elapsed = this.clock.getElapsedTime();
    if (this.openWorld) this.openWorld.setIronGateOpen(this.snapshot.schoolIronGateUnlocked, delta);
    if (this.activeZone) {
      stepPlayerCatAndCamera({ delta, elapsed, zone: this.activeZone, openWorldMode: !!this.openWorld, colliders: this.openWorld?.colliders ?? [], wallOccluders: this.openWorld?.wallOccluders ?? [], isWaterBlocked: this.openWorld?.isWaterBlocked, snapshot: this.snapshot, callbacks: this.callbacks, keys: this.keys, state: this.actorState, camState: this.camState, playerGroup: this.playerGroup, playerSprite: this.playerSprite, oilLampLight: this.oilLampLight, catGroup: this.catGroup, catRig: this.catRig, petLight: this.petLight, glints: this.glints, camera: this.camera, catFrames: this.catFrames, actorImages: this.actorImages, actorScale: this.actorScale, actorOffset: this.actorOffset, activeHotspots: this.activeHotspots, hotspotAnomalyFlag: this.hotspotAnomalyFlag, activePortals: this.activePortals });
      this.colliderDebug?.syncPlayer(this.playerGroup.position, this.snapshot.schoolIronGateUnlocked);
    }
    stepAtmosphereAndWeather({ delta, elapsed, snapshot: this.snapshot, scene: this.scene, fog: this.fog, sunLight: this.sunLight, hemiLight: this.hemiLight, activeZone: this.activeZone, warmthMotes: this.warmthMotes, dynamicNpcs: this.dynamicNpcs, weatherPoints: this.weatherPoints, playerPos: this.playerGroup.position });
    this.frames++; const now = performance.now();
    if (now - this.measuredAt >= 750) { this.fps = Math.round((1000 * this.frames) / (now - this.measuredAt)); this.measuredAt = now; this.frames = 0; }
    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) this.afterDraw(this.tick); else this.frameId = window.requestAnimationFrame(this.tick);
  };
  public dispose() {
    this.disposed = true; this.cancelPlayerSheetLoad?.(); window.cancelAnimationFrame(this.frameId); window.clearTimeout(this.frameId);
    this.detachOrbit(); window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.onBlur); this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    audioSynth.setRainAmbience(false); this.releaseActiveScene();
    this.dynamicPetResources.forEach((o) => o.dispose()); this.environment.dispose(); this.sunLight.shadow.dispose();
    this.actorImages.cat?.dispose();
    for (const sh of [this.playerShadow, this.catShadow]) { sh.geometry.dispose(); (sh.material as THREE.Material).dispose(); }
    this.playerGroup.userData.disposeDemo?.();
    this.playerSprite.dispose(); this.catRig.dispose(); this.catFrames.dispose(); this.contactShadowTex.dispose();
    this.assetLoader.dispose(); this.weatherPoints.geometry.dispose(); this.weatherMat.dispose();
    releaseMaterials(); this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) this.container.removeChild(this.renderer.domElement);
  }
}
