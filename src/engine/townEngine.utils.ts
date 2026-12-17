import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ZoneId } from '../data/worldMap';
import { HotspotDefinition } from '../data/questsAndGates';
import { computeNpcStage } from '../data/npcs';
import { createThreeStateNpcSprites } from './pixelSprites';
import { ZoneSceneResult } from '../scenes/types';
import {
  ATMOSPHERE_PRESETS, DynamicNpcEntry, EngineSnapshot, NPCS_BY_ZONE, OPEN_WORLD_NPCS, PARTICLE_COUNT, WarmthMoteEntry,
} from './townEngine.constants';
import { createAntiZFightShadow } from './SpriteAnimator';

const _cFog = new THREE.Color(), _cBg = new THREE.Color(), _cSun = new THREE.Color(), _cSky = new THREE.Color(), _cGnd = new THREE.Color();

export function createContactShadowMesh(tex: THREE.Texture, rw: number, rh: number, op: number, y: number): THREE.Mesh {
  const m = createAntiZFightShadow(tex, rw, rh, op);
  m.position.y = y;
  return m;
}

export function initRendererAndLights(container: HTMLElement, scene: THREE.Scene, isSoftwareGl: boolean) {
  const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
  const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
  renderer.setSize(w, h); renderer.shadowMap.enabled = !isSoftwareGl; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  container.appendChild(renderer.domElement);

  scene.background = new THREE.Color(0x060b10);
  const fog = new THREE.FogExp2(0x0b141a, 0.034);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04); scene.environment = environment.texture; scene.environmentIntensity = 0.08;
  room.dispose(); pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(45, w / h, 0.12, 135);
  camera.position.set(-46, 2.8, 40);
  const hemiLight = new THREE.HemisphereLight(0x172633, 0x080c0f, 0.28);
  const sunLight = new THREE.DirectionalLight(0x52738c, 0.48);
  sunLight.position.set(-18, 26, 14); sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, { near: 2, far: 92, left: -30, right: 30, top: 30, bottom: -30 });
  sunLight.shadow.bias = -0.0006; sunLight.shadow.normalBias = 0.03;
  scene.add(hemiLight, sunLight, sunLight.target);
  return { renderer, maxAnisotropy, fog, environment, camera, hemiLight, sunLight };
}

export function createWeatherSystem(visible: boolean) {
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const weatherMat = new THREE.PointsMaterial({ color: 0xbdd0db, size: 0.04, transparent: true, opacity: 0.56, depthWrite: false });
  const weatherPoints = new THREE.Points(pGeo, weatherMat);
  weatherPoints.frustumCulled = false;
  weatherPoints.visible = visible;
  return { weatherPoints, weatherMat };
}

export function disposeZoneScene(sc: ZoneSceneResult, contactShadowTex: THREE.Texture, isMahavira: boolean) {
  const textures = new Set<THREE.Texture>();
  sc.group.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture && v !== contactShadowTex && !v.userData.shared) textures.add(v);
      if ((isMahavira || o instanceof THREE.Sprite || o instanceof THREE.Points) && !m.userData?.shared) m.dispose();
    }
    if ((isMahavira || o instanceof THREE.Points) && !(o instanceof THREE.Sprite) && !o.geometry.userData?.shared) o.geometry.dispose();
  });
  sc.dispose();
  textures.forEach((t) => t.dispose());
}

export function buildDynamicZoneProps(
  zoneId: ZoneId, activeZone: ZoneSceneResult, activeHotspots: HotspotDefinition[], contactShadowTex: THREE.Texture, openWorldMode: boolean
) {
  const overlay = new THREE.Group();
  const dynamicNpcs: DynamicNpcEntry[] = [];
  const warmthMotes: WarmthMoteEntry[] = [];
  const disposables: { dispose: () => void }[] = [];

  const shadowGeo = new THREE.PlaneGeometry(1.15, 0.56);
  const shadowMat = new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.65, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pedGeo = new THREE.BoxGeometry(0.46, 0.34, 0.36);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x4b3a2b, roughness: 0.85, emissive: 0x5c3e1b, emissiveIntensity: 0.35 });
  const moteGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xffdf8e }), paleMat = new THREE.MeshBasicMaterial({ color: 0xc9f2f0 });
  disposables.push(shadowGeo, shadowMat, pedGeo, pedMat, moteGeo, goldMat, paleMat);

  const npcList = openWorldMode
    ? OPEN_WORLD_NPCS.map((n) => ({ profile: n, x: n.wx, z: n.wz }))
    : (NPCS_BY_ZONE.get(zoneId) ?? []).map((n) => ({ profile: n, x: n.x, z: n.z }));

  for (const { profile, x, z } of npcList) {
    const textures = createThreeStateNpcSprites(profile.spriteArchetype);
    const gy = activeZone.getGroundHeight(x, z);
    const mat = new THREE.SpriteMaterial({ map: textures.stage0, alphaTest: 0.5, depthWrite: true, transparent: false });
    disposables.push(mat);
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(profile.spriteArchetype === 'school_pair' ? 1.46 : 1.2, 1.85, 1);
    sprite.position.set(x, gy + 0.925, z);
    const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.set(x, gy + 0.02, z);
    overlay.add(sprite, sh);
    dynamicNpcs.push({ profile, sprite, textures, baseY: gy + 0.925, baseX: x, baseZ: z, cachedStage: 0 });
  }

  activeHotspots.filter((h) => h.kind === 'warmth').forEach((spot, sIdx) => {
    const gy = activeZone.getGroundHeight(spot.x, spot.z);
    const prop = new THREE.Mesh(pedGeo, pedMat); prop.position.set(spot.x, gy + 0.17, spot.z); prop.rotation.y = 0.25 + sIdx * 0.4;
    overlay.add(prop);
    for (let m = 0; m < 3; m++) {
      const mesh = new THREE.Mesh(moteGeo, m === 2 ? paleMat : goldMat), cy = gy + 0.62 + m * 0.28;
      mesh.position.set(spot.x, cy, spot.z); overlay.add(mesh);
      warmthMotes.push({ mesh, cx: spot.x, cy, cz: spot.z, phase: sIdx * 1.7 + m * 2.1, r: 0.26 + m * 0.08 });
    }
  });
  return { overlay, dynamicNpcs, warmthMotes, disposables };
}

export function applySpiritVisibility(activeZone: ZoneSceneResult, dynamicNpcs: DynamicNpcEntry[], snapshot: EngineSnapshot) {
  const isSpirit = snapshot.isSpiritVision;
  for (const obj of activeZone.spiritOnlyObjects) obj.visible = isSpirit;
  for (const npc of activeZone.npcBillboards) {
    const m = npc.sprite.material as THREE.SpriteMaterial;
    m.map = isSpirit ? npc.spiritTex : npc.surfaceTex; m.needsUpdate = true;
  }
  for (const npc of dynamicNpcs) {
    const stage = computeNpcStage(npc.profile, snapshot);
    npc.cachedStage = stage;
    const tex = stage === 2 ? npc.textures.stage2 : stage === 1 ? npc.textures.stage1 : npc.textures.stage0;
    const mat = npc.sprite.material as THREE.SpriteMaterial;
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
  }
}

export function stepAtmosphereAndWeather(params: {
  delta: number; elapsed: number; snapshot: EngineSnapshot; scene: THREE.Scene; fog: THREE.FogExp2;
  sunLight: THREE.DirectionalLight; hemiLight: THREE.HemisphereLight; activeZone: ZoneSceneResult | null;
  warmthMotes: WarmthMoteEntry[]; dynamicNpcs: DynamicNpcEntry[]; weatherPoints: THREE.Points; playerPos: THREE.Vector3;
}) {
  const { delta, elapsed, snapshot, scene, fog, sunLight, hemiLight, activeZone, warmthMotes, dynamicNpcs, weatherPoints, playerPos } = params;
  const sp = snapshot.isSpiritVision, rain = snapshot.weather === 'rain', ash = snapshot.weather === 'ash';
  const [fogHex, bgHex, sunHex, skyHex, gndHex, fogDensity, envInt, sunInt, hemiInt] = sp
    ? ATMOSPHERE_PRESETS.spirit : ash ? ATMOSPHERE_PRESETS.ash : rain ? ATMOSPHERE_PRESETS.rain : ATMOSPHERE_PRESETS.sunny;

  _cFog.setHex(fogHex); _cBg.setHex(bgHex); _cSun.setHex(sunHex); _cSky.setHex(skyHex); _cGnd.setHex(gndHex);
  const k = 1 - Math.exp(-4.5 * delta);
  fog.color.lerp(_cFog, k); (scene.background as THREE.Color).lerp(_cBg, k);
  fog.density = THREE.MathUtils.damp(fog.density, fogDensity, 4.5, delta);
  scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, envInt, 4.5, delta);
  sunLight.color.lerp(_cSun, k); sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, sunInt, 4.5, delta);
  // Low-angle ~23° golden-hour sun on sunny days for long architectural shadows vs high overcast in rain
  const sunOffX = rain ? -16 : -38;
  const sunOffY = rain ? 32 : 17;
  const sunOffZ = rain ? 14 : 16;
  sunLight.position.set(playerPos.x + sunOffX, playerPos.y + sunOffY, playerPos.z + sunOffZ);
  sunLight.target.position.copy(playerPos);
  sunLight.target.updateMatrixWorld();

  hemiLight.color.lerp(_cSky, k); hemiLight.groundColor.lerp(_cGnd, k);
  hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, hemiInt, 4.5, delta);

  if (activeZone) {
    const tr = rain ? 0.36 : 0.86, tm = rain ? 0.16 : 0.03;
    for (const m of activeZone.wetMaterials) { m.roughness = THREE.MathUtils.damp(m.roughness, tr, 3.5, delta); m.metalness = THREE.MathUtils.damp(m.metalness, tm, 3.5, delta); }
    for (const l of activeZone.lanterns) {
      l.pivot.rotation.z = Math.sin(elapsed * 1.85 + l.phase) * (rain || ash ? 0.11 : 0.055);
      const hex = sp ? l.spiritColor : l.baseColor;
      l.glowMat.color.setHex(hex); l.glowMat.emissive.setHex(hex);
      // Eerie unstable lantern flicker: rare sharp dips like haunted candle draft
      const flickWave = Math.sin(elapsed * 7.3 + l.phase * 3.1) * Math.sin(elapsed * 19.7 + l.phase);
      const dip = flickWave > 0.86 ? 0.38 : 1.0;
      l.glowMat.emissiveIntensity = (sp ? 2.15 : rain || ash ? 1.75 : 1.25) * dip;
      if (l.haloMat) l.haloMat.opacity = (sp ? 0.72 : rain || ash ? 0.62 : 0.44) * dip;
      if (l.light) { l.light.color.setHex(hex); l.light.intensity = (sp ? 3.2 : rain || ash ? 2.6 : 1.4) * dip; }
    }
    activeZone.update?.(elapsed, delta, sp, rain, snapshot.templeStage);
  }

  for (const m of warmthMotes) {
    const a = elapsed * 1.45 + m.phase;
    m.mesh.position.set(m.cx + Math.cos(a) * m.r, m.cy + Math.sin(elapsed * 2.1 + m.phase) * 0.14, m.cz + Math.sin(a) * m.r);
  }
  for (const n of dynamicNpcs) {
    const gy = activeZone ? activeZone.getGroundHeight(n.baseX, n.baseZ) : 0;
    n.baseY = gy + 0.925;
    if (n.cachedStage === 2) {
      n.sprite.position.y = n.baseY + Math.sin(elapsed * 4.5 + n.baseX) * 0.04;
      n.sprite.position.x = n.baseX + Math.sin(elapsed * 21 + n.baseX) * 0.016;
    } else {
      n.sprite.position.y = n.baseY + Math.sin(elapsed * 1.8 + n.baseX) * 0.018;
      n.sprite.position.x = n.baseX;
    }
  }

  if (weatherPoints.visible) {
    const posAttr = weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      if (ash) { arr[idx] += Math.sin(elapsed * 1.4 + i) * delta * 0.65; arr[idx + 1] -= delta * 1.65; }
      else { arr[idx] -= delta * 1.4; arr[idx + 1] -= delta * 12.5; }
      if (arr[idx + 1] < playerPos.y - 0.5) {
        arr[idx + 1] = playerPos.y + 12.5 + Math.random() * 2;
        arr[idx] = playerPos.x + (Math.random() - 0.5) * 32;
        arr[idx + 2] = playerPos.z + (Math.random() - 0.5) * 32;
      }
    }
    posAttr.needsUpdate = true;
  }
}
