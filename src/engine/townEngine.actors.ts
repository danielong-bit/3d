import { attachLocalDemo } from './localDemo';
import * as THREE from 'three';
import type { HotspotDefinition } from '../data/questsAndGates';
import type { WalkPortal } from '../data/worldMap';
import type { ZoneSceneResult } from '../scenes/types';
import { audioSynth } from './audioSynth';
import type { SpriteDirection } from './pixelSprites';
import type { EngineCallbacks, EngineSnapshot } from './townEngine.constants';
import {
  ColliderBox, PhysicsWorldState, stepPlayerPhysics,
} from './PlayerPhysics';
import {
  PixelBillboardRig, createAntiZFightShadow, createPixelBillboard,
  orientCylindricalBillboard,
} from './SpriteAnimator';
import { PlayerSpriteController } from './PlayerSpriteController';
import { getCachedNormalizedLinSheet } from './SpriteSheetNormalizer';
import {
  OrbitCameraState, getCameraMoveBasis, stepOrbitCameraWithSpringArm,
} from './orbitCamera.utils';
import { detectZoneAt, OutdoorZoneId } from '../data/openWorld.data';

export function createActorRigs(
  catTex: THREE.Texture, shadowTex: THREE.Texture,
  playerGroup: THREE.Group, catGroup: THREE.Group, glints: THREE.Group, petLight: THREE.PointLight
) {
  // Unique authoritative playerSpriteMesh (1.9x1.9 bottom-anchored square, zero legacy placeholder)
  playerGroup.rotation.set(0, 0, 0);
  const playerSprite = new PlayerSpriteController(getCachedNormalizedLinSheet());
  const playerShadow = createAntiZFightShadow(shadowTex, 1.08, 0.54, 0.72);
  const oilLampLight = new THREE.PointLight(0xffaa44, 5.2, 13.5, 1.55);
  oilLampLight.castShadow = false;
  oilLampLight.position.set(0.35, 1.12, 0.45);
  playerGroup.add(playerSprite.mesh, playerShadow, oilLampLight);
  attachLocalDemo(playerGroup, playerSprite.mesh);

  const catRig = createPixelBillboard(catTex, 0.76, 0.64);
  const catShadow = createAntiZFightShadow(shadowTex, 0.68, 0.34, 0.62);
  petLight.position.y = 0.55;
  const mote = new THREE.OctahedronGeometry(0.028);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffda77 });
  for (let i = 0; i < 12; i++) glints.add(new THREE.Mesh(mote, gold));
  catGroup.add(catRig.mesh, catShadow, glints, petLight);

  return { playerSprite, playerShadow, oilLampLight, catRig, catShadow, dynamicPetResources: [mote, gold] };
}

export interface ActorRuntimeState {
  petTime: number;
  facingX: number;
  facingZ: number;
  playerDir: SpriteDirection;
  stepAudioTimer: number;
  operaChimeTimer: number;
  catFacing: 'left' | 'right';
  catAlert: boolean;
  nearestHotspot: HotspotDefinition | null;
  nearestPortal: WalkPortal | null;
  lastOutdoorZone: OutdoorZoneId;
}

export interface ActorStepContext {
  delta: number; elapsed: number; zone: ZoneSceneResult; openWorldMode: boolean;
  colliders: readonly ColliderBox[]; wallOccluders: readonly THREE.Object3D[]; isWaterBlocked?: (x: number, z: number) => boolean;
  snapshot: EngineSnapshot; callbacks: EngineCallbacks; keys: Set<string>;
  state: ActorRuntimeState; camState: OrbitCameraState;
  playerGroup: THREE.Group; playerSprite: PlayerSpriteController; oilLampLight: THREE.PointLight;
  catGroup: THREE.Group; catRig: PixelBillboardRig; petLight: THREE.PointLight; glints: THREE.Group;
  camera: THREE.PerspectiveCamera;
  catFrames: { left: THREE.Texture[]; right: THREE.Texture[]; alertLeft: THREE.Texture; alertRight: THREE.Texture };
  actorImages: Partial<Record<'cat', THREE.Texture>>;
  actorScale: { cat: number }; actorOffset: { cat: number };
  activeHotspots: HotspotDefinition[]; hotspotAnomalyFlag: boolean[]; activePortals: WalkPortal[];
}

export function stepPlayerCatAndCamera(c: ActorStepContext) {
  const { delta, elapsed, zone, snapshot, keys, state: s, camState } = c;
  const dt = Math.min(0.05, delta);
  s.petTime = Math.max(0, s.petTime - dt);

  // 1. Camera-relative WASD input (Arrow keys rotate 360° orbit camera!)
  let inFwd = 0, inRight = 0;
  if (!snapshot.isPaused && s.petTime <= 0) {
    if (keys.has('KeyW')) inFwd += 1;
    if (keys.has('KeyS')) inFwd -= 1;
    if (keys.has('KeyD')) inRight += 1;
    if (keys.has('KeyA')) inRight -= 1;
  }

  let moving = false;
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = running ? 6.2 : 4.05;

  if (inFwd !== 0 || inRight !== 0) {
    // Walking automatically exits scenic canal bench rest mode
    camState.scenicMode = false;
    const basis = getCameraMoveBasis(camState.yaw);
    let vx = basis.fwdX * inFwd + basis.rightX * inRight;
    let vz = basis.fwdZ * inFwd + basis.rightZ * inRight;
    const len = Math.hypot(vx, vz);
    if (len > 1e-5) {
      vx /= len; vz /= len;
      s.facingX = vx;
      s.facingZ = vz;
      const physWorld: PhysicsWorldState = {
        bounds: zone.bounds,
        colliders: c.colliders as ColliderBox[],
        getTerrainHeight: zone.getGroundHeight,
        isWaterBlocked: c.isWaterBlocked,
      };
      moving = stepPlayerPhysics(c.playerGroup.position, vx * speed * dt, vz * speed * dt, physWorld, snapshot.schoolIronGateUnlocked, dt);
      zone.constrain?.(c.playerGroup.position);
      s.stepAudioTimer += dt * (running ? 1.45 : 1);
      if (moving && s.stepAudioTimer > 0.35) {
        s.stepAudioTimer = 0;
        audioSynth.playStep();
      }
    }
  } else {
    const gy = zone.getGroundHeight(c.playerGroup.position.x, c.playerGroup.position.z);
    c.playerGroup.position.y = THREE.MathUtils.damp(c.playerGroup.position.y, gy, 20, dt);
  }

  // 2. Step 360° Free Orbit Camera + Raycaster Spring-Arm BEFORE sprite orientation so billboard matches exact frame camera!
  stepOrbitCameraWithSpringArm({
    camera: c.camera,
    camState,
    playerPos: c.playerGroup.position,
    keys,
    wallOccluders: c.wallOccluders,
    getTerrainHeight: zone.getGroundHeight,
    paused: snapshot.isPaused,
    delta: dt,
  });

  // 3. Unique authoritative playerSpriteMesh: keep playerRoot rotation strictly (0,0,0), align mesh purely to cameraYaw
  c.playerGroup.rotation.set(0, 0, 0);
  const bend = Math.sin((s.petTime / 0.95) * Math.PI);
  s.playerDir = c.playerSprite.update({
    cameraYaw: camState.yaw,
    facingDir: { x: s.facingX, z: s.facingZ },
    moving,
    running,
    delta: dt,
    petBend: bend,
  });

  c.playerGroup.userData.updateDemo?.(dt, moving, running, s.facingX, s.facingZ);

  // 4. Oil Lamp dynamic illumination (the single warm PointLight cutting through the dark fog!)
  c.oilLampLight.position.set(s.facingX * 0.35, 1.15, s.facingZ * 0.35);
  const baseInt = snapshot.isSpiritVision ? 6.2 : snapshot.weather !== 'sunny' ? 5.6 : 4.2;
  c.oilLampLight.intensity = baseInt * (snapshot.lampBoostActive ? 1.55 : 1) + Math.sin(elapsed * 9.5) * 0.24 + Math.sin(elapsed * 17.3) * 0.11;
  c.oilLampLight.distance = THREE.MathUtils.damp(c.oilLampLight.distance, 12.5 + snapshot.oilLampRangeBonus + (snapshot.lampBoostActive ? 7.5 : 0), 5, dt);

  // 5. Seamless Open-World Zone Auto-Detection & Opera Stage Proximity Ambience
  const px = c.playerGroup.position.x;
  const pz = c.playerGroup.position.z;
  if (c.openWorldMode) {
    const detected = detectZoneAt(px, pz, s.lastOutdoorZone);
    if (detected !== s.lastOutdoorZone) {
      s.lastOutdoorZone = detected;
      c.callbacks.onZoneEntered?.(detected);
    }
    const operaDist2 = (px - 16.5) ** 2 + (pz - 6.2) ** 2;
    if (operaDist2 < 100) {
      s.operaChimeTimer += dt;
      if (s.operaChimeTimer > 4.2) {
        s.operaChimeTimer = 0;
        audioSynth.playChime(snapshot.isSpiritVision ? 'locked' : 'paper');
      }
    }
  }

  // 6. Nearest Hotspot & Portal Detection
  const bellExt = snapshot.catBell ? 3.8 : 1.5;
  let closest: HotspotDefinition | null = null, closestD2 = Infinity, nearAnomaly = snapshot.isSpiritVision;
  for (let i = 0; i < c.activeHotspots.length; i++) {
    const h = c.activeHotspots[i], dx = px - h.x, dz = pz - h.z, d2 = dx * dx + dz * dz, warnR = h.interactRadius + bellExt;
    if (!nearAnomaly && c.hotspotAnomalyFlag[i] && d2 < warnR * warnR) nearAnomaly = true;
    if (d2 < h.interactRadius * h.interactRadius && d2 < closestD2) { closest = h; closestD2 = d2; }
  }
  if (closest?.id !== s.nearestHotspot?.id || nearAnomaly !== s.catAlert) {
    if (nearAnomaly && !s.catAlert) audioSynth.playCatGrowl();
    s.nearestHotspot = closest; s.catAlert = nearAnomaly;
    c.callbacks.onNearbyHotspotChange(closest, nearAnomaly);
  }

  let closestP: WalkPortal | null = null, closestPD2 = Infinity;
  for (const p of c.activePortals) {
    if (p.requiresIronGate && !snapshot.schoolIronGateUnlocked) continue;
    const dx = px - p.x, dz = pz - p.z, d2 = dx * dx + dz * dz;
    if (d2 < p.radius * p.radius && d2 < closestPD2) { closestP = p; closestPD2 = d2; }
  }
  if (closestP?.id !== s.nearestPortal?.id) {
    s.nearestPortal = closestP;
    c.callbacks.onNearbyPortalChange(closestP);
  }

  // 7. Black Cat Companion Physics & Cylindrical Billboard
  c.petLight.intensity = 3.2 * bend;
  c.glints.visible = s.petTime > 0;
  if (c.glints.visible) {
    c.glints.children.forEach((m, i) => {
      const th = elapsed * 2 + i * 2.4;
      m.position.set(0.45 * Math.sin(th), 0.3 + (1 - s.petTime) * 0.7 + 0.23 * Math.cos(3 * th), 0.34 * Math.cos(th));
      m.scale.setScalar(bend * (1 + 0.4 * Math.sin(i + elapsed * 8)));
    });
  }
  const desX = THREE.MathUtils.clamp(px + (s.petTime > 0 ? s.facingX * 0.72 : -s.facingX * 1.15 - s.facingZ * 0.45), zone.bounds.minX, zone.bounds.maxX);
  const desZ = THREE.MathUtils.clamp(pz + (s.petTime > 0 ? s.facingZ * 0.72 : -s.facingZ * 1.15 + s.facingX * 0.45), zone.bounds.minZ, zone.bounds.maxZ);
  const cdx = desX - c.catGroup.position.x, cdz = desZ - c.catGroup.position.z, cDist = Math.hypot(cdx, cdz);
  if (cDist > 0.16) {
    c.catGroup.position.x = THREE.MathUtils.damp(c.catGroup.position.x, desX, 4.4, dt);
    c.catGroup.position.z = THREE.MathUtils.damp(c.catGroup.position.z, desZ, 4.4, dt);
    if (Math.abs(cdx) > 0.05) s.catFacing = cdx > 0 ? 'right' : 'left';
  }
  const catTargetY = zone.getGroundHeight(c.catGroup.position.x, c.catGroup.position.z);
  c.catGroup.position.y = Math.abs(catTargetY - c.catGroup.position.y) > 0.45
    ? catTargetY
    : THREE.MathUtils.damp(c.catGroup.position.y, catTargetY, 18, dt);
  orientCylindricalBillboard(c.catRig.mesh, c.camera);

  const catTex = c.actorImages.cat;
  let nextCat: THREE.Texture = s.catAlert
    ? (s.catFacing === 'right' ? c.catFrames.alertRight : c.catFrames.alertLeft)
    : (s.catFacing === 'right' ? c.catFrames.right : c.catFrames.left)[cDist > 0.25 ? Math.floor(elapsed * 10) & 3 : 0];
  if (catTex) {
    nextCat = catTex;
    catTex.repeat.x = s.catFacing === 'left' ? -1 : 1;
    catTex.offset.x = s.catFacing === 'left' ? 1 : 0;
  }
  c.catRig.mesh.scale.set(0.76 * c.actorScale.cat, 0.64 * c.actorScale.cat, 1);
  c.catRig.mesh.position.y = c.actorOffset.cat;
  if (c.catRig.material.map !== nextCat) {
    nextCat.magFilter = THREE.NearestFilter;
    nextCat.minFilter = THREE.NearestFilter;
    c.catRig.material.map = nextCat;
    c.catRig.material.needsUpdate = true;
  }
}
