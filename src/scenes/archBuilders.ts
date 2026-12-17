import * as THREE from 'three';
import { joinery, tiledRoof } from './craft';
import { LanternRig } from './types';
import { createSignboardTexture, createTalismanDecalTexture } from '../engine/proceduralTextures';
import { createHotspotMarker, createLantern, disposeZoneGroup } from './lanternRig.utils';
import {
  SharedArchMaterials, createFlagstoneGround, createForegroundPillar,
  createSharedArchMaterials, createStylizedTree, createZoneKit,
} from './zoneKit.utils';
import { getGroundAoTexture, getWarmDoorGlowTexture } from './groundDecals.utils';

export type { SharedArchMaterials };
export {
  createFlagstoneGround, createForegroundPillar, createHotspotMarker, createLantern,
  createSharedArchMaterials, createStylizedTree, createZoneKit, disposeZoneGroup,
};

export interface ShopBuildingOptions {
  width: number;
  height: number;
  depth: number;
  wallStyle: 'greyBrick' | 'plaster';
  signTitle?: string;
  signSubtitle?: string;
  signStyle?: 'goldBlack' | 'whiteFuneral' | 'crimsonTemple';
  lanternStyle?: 'warmRed' | 'paleWhite';
  warmWindows?: boolean;
  recessedDoor?: boolean;
  withLight?: boolean;
  maxAnisotropy: number;
  lanternsOut: LanternRig[];
  phaseSeed?: number;
  stories?: 1 | 2;
  horseHeadGables?: boolean;
}

export function createJiangnanShopBuilding(mats: SharedArchMaterials, opts: ShopBuildingOptions): THREE.Group {
  const g = new THREE.Group();
  g.userData.solidBuilding = opts.signTitle || '江南古镇建筑';
  const { width: w, height: h, depth: d } = opts;
  const wallMat = opts.wallStyle === 'plaster' ? mats.plasterWall : mats.greyBrick;
  const addM = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, cast = false, recv = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (cast) m.castShadow = true;
    if (recv) m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // Dark contact AO shadow skirt grounding the plinth into the flagstones
  const aoMat = new THREE.MeshBasicMaterial({
    map: getGroundAoTexture(), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const aoSkirt = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.4, d + 1.4), aoMat);
  aoSkirt.rotation.x = -Math.PI / 2;
  aoSkirt.position.set(0, 0.014, 0.12);
  aoSkirt.userData.skipCollider = true;
  g.add(aoSkirt);

  addM(new THREE.BoxGeometry(w + 0.16, 0.48, d + 0.14), mats.stonePlinth, 0, 0.24, 0, true, true);
  addM(new THREE.BoxGeometry(w, h, d), wallMat, 0, h / 2 + 0.45, 0, true, true);

  const pierW = Math.min(0.65, w * 0.14), pierD = 0.52;
  for (const side of [-1, 1]) {
    addM(new THREE.BoxGeometry(pierW, h - 0.1, pierD), mats.greyBrick, side * (w / 2 - pierW / 2), h / 2 + 0.45, d / 2 + pierD / 2 - 0.05, true, true);
    const colX = side * (w / 2 - pierW - 0.18);
    addM(new THREE.CylinderGeometry(0.11, 0.13, h - 0.2, 8), mats.darkWood, colX, h / 2 + 0.4, d / 2 + 0.34, true);
    addM(new THREE.CylinderGeometry(0.18, 0.21, 0.24, 10), mats.stonePlinth, colX, 0.12, d / 2 + 0.34);
  }

  if (opts.recessedDoor !== false) {
    const doorW = Math.min(2.0, w * 0.36), doorH = 2.45;
    addM(new THREE.BoxGeometry(doorW, doorH, 0.12), mats.darkWood, 0, doorH / 2 + 0.46, d / 2 + 0.03, false, true);
    addM(new THREE.BoxGeometry(doorW + 0.36, 0.24, 0.32), mats.darkWood, 0, doorH + 0.56, d / 2 + 0.14, true);
    for (const side of [-1, 1]) addM(new THREE.BoxGeometry(0.18, doorH + 0.1, 0.3), mats.darkWood, side * (doorW / 2 + 0.09), doorH / 2 + 0.46, d / 2 + 0.14, true);
    addM(new THREE.BoxGeometry(doorW + 0.6, 0.22, 0.62), mats.stonePlinth, 0, 0.11, d / 2 + 0.35, false, true);
    for (const kx of [-0.24, 0.24]) addM(new THREE.TorusGeometry(0.08, 0.02, 8, 14), mats.bronzeMetal, kx, 1.55, d / 2 + 0.12);
  }

  const winMat = opts.warmWindows !== false ? mats.warmWindow : mats.dimWindow;
  if (opts.signTitle !== '百草堂') {
    const bay = Math.max(w * 0.5 - 2.13, 0.57);
    for (const side of [-1, 1]) addM(new THREE.PlaneGeometry(bay, 1.65), winMat, side * (1.19 + bay / 2), 1.86, d / 2 + 0.117);
  }
  const winCount = w >= 5.2 ? 3 : 2;
  for (let i = 0; i < winCount; i++) {
    const wx = -w * 0.28 + (i * (w * 0.56)) / Math.max(1, winCount - 1);
    addM(new THREE.BoxGeometry(1.06, 1.18, 0.14), mats.darkWood, wx, h - 0.85, d / 2 + 0.05);
    addM(new THREE.PlaneGeometry(0.9, 1.02), winMat, wx, h - 0.85, d / 2 + 0.13);
  }

  const midEave = tiledRoof(w + 0.62, 1.19, 0.36, true);
  midEave.position.set(0, 3.17, d / 2 + 0.48);
  midEave.userData.isRoofEave = true;
  const upperRoof = tiledRoof(w + 0.93, d + 1.68, 1.16);
  upperRoof.position.y = h + 0.43;
  upperRoof.userData.isRoofEave = true;
  const carvings = joinery(w, h, opts.signTitle, opts.recessedDoor !== false);
  carvings.position.z = d / 2;
  carvings.userData.isRoofEave = true;
  g.add(midEave, upperRoof, carvings);

  if (opts.signTitle) {
    const signTex = createSignboardTexture(opts.signTitle, opts.signSubtitle ?? '', opts.signStyle ?? 'goldBlack', opts.maxAnisotropy);
    const plaque = addM(
      new THREE.BoxGeometry(2.35, 0.85, 0.12),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xe6bb83, emissiveIntensity: 0.27, roughness: 0.65, metalness: 0.15 }),
      0, 3.75, d / 2 + 0.89, true
    );
    plaque.rotation.x = 0.12;
  }

  // 2nd-story cantilevered timber gallery balcony, balustrades & stepped Jiangnan horse-head gable walls (马头墙)
  const isTwoStory = opts.stories === 2 || h >= 6.4;
  if (isTwoStory) {
    const balY = 3.58;
    const deck = addM(new THREE.BoxGeometry(w + 0.24, 0.22, 1.08), mats.darkWood, 0, balY, d / 2 + 0.56, true, true);
    deck.userData.isRoofEave = true;
    const railTop = addM(new THREE.BoxGeometry(w + 0.2, 0.1, 0.1), mats.darkWood, 0, balY + 0.96, d / 2 + 1.04);
    const railMid = addM(new THREE.BoxGeometry(w + 0.2, 0.08, 0.08), mats.darkWood, 0, balY + 0.48, d / 2 + 1.04);
    railTop.userData.isRoofEave = true; railMid.userData.isRoofEave = true;
    const posts = Math.max(4, Math.floor(w / 1.1));
    for (let i = 0; i <= posts; i++) {
      const px = -w * 0.48 + (i / posts) * (w * 0.96);
      const p = addM(new THREE.BoxGeometry(0.08, 0.96, 0.08), mats.darkWood, px, balY + 0.48, d / 2 + 1.04);
      p.userData.isRoofEave = true;
    }
    for (const side of [-1, 1]) {
      const col2 = addM(new THREE.CylinderGeometry(0.09, 0.11, h - balY + 0.3, 8), mats.darkWood, side * (w * 0.46), balY + (h - balY) * 0.5, d / 2 + 0.96, true);
      col2.userData.isRoofEave = true;
    }
  }
  if (opts.horseHeadGables || isTwoStory) {
    for (const side of [-1, 1]) {
      const gx = side * (w * 0.5 + 0.16);
      const tiers: [number, number, number][] = [[h + 0.55, d + 0.55, 1.1], [h + 1.25, d * 0.64, 0.95], [h + 1.85, d * 0.32, 0.72]];
      for (const [ty, td, th] of tiers) {
        const gw = addM(new THREE.BoxGeometry(0.32, th, td), mats.plasterWall, gx, ty, 0, true, true);
        const cap = addM(new THREE.BoxGeometry(0.48, 0.16, td + 0.24), mats.roofTile, gx, ty + th * 0.5 + 0.08, 0, true);
        gw.userData.isRoofEave = true; cap.userData.isRoofEave = true;
      }
    }
  }

  // Warm amber doorway light pool spilling onto flagstones outside lit storefronts
  if (opts.warmWindows !== false) {
    const glowMat = new THREE.MeshBasicMaterial({
      map: getWarmDoorGlowTexture(), transparent: true, opacity: 0.58, depthWrite: false,
      blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, 3.6), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0, 0.022, d / 2 + 1.65);
    glow.userData.skipCollider = true;
    g.add(glow);
  }

  const lStyle = opts.lanternStyle ?? 'warmRed', seed = opts.phaseSeed ?? 0;
  [-1, 1].forEach((side, idx) => {
    const { group: lGroup, rig } = createLantern(lStyle, Boolean(opts.withLight && idx === 0), seed + idx * 1.4);
    lGroup.position.set(side * (w * 0.34), isTwoStory ? 3.22 : 3.05, d / 2 + 0.88);
    g.add(lGroup);
    opts.lanternsOut.push(rig);
  });
  return g;
}

export function createVendingMachine(maxAnisotropy: number, spiritOnlyOut: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.solidProp = '自动贩卖机';
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.08, 0.78), new THREE.MeshStandardMaterial({ color: 0x8d2420, roughness: 0.42, metalness: 0.35 }));
  body.position.y = 1.04; body.castShadow = body.receiveShadow = true;
  g.add(body);

  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#201516'; ctx.fillRect(0, 0, 128, 192);
  ctx.fillStyle = '#e8d9c0'; ctx.fillRect(10, 14, 108, 112);
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = '#4a3d38'; ctx.fillRect(10, 44 + row * 34, 108, 4);
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = '#992222'; ctx.fillRect(18 + col * 20, 22 + row * 34, 11, 20);
      ctx.fillStyle = '#d4b886'; ctx.fillRect(20 + col * 20, 18 + row * 34, 7, 4);
    }
  }
  ctx.fillStyle = '#a8221e'; ctx.fillRect(16, 142, 96, 32);
  const dispTex = new THREE.CanvasTexture(c);
  dispTex.colorSpace = THREE.SRGBColorSpace; dispTex.anisotropy = maxAnisotropy;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.44), new THREE.MeshStandardMaterial({ map: dispTex, emissive: 0xffb896, emissiveMap: dispTex, emissiveIntensity: 0.65, roughness: 0.25 }));
  glass.position.set(0, 1.18, 0.4);
  g.add(glass);

  const talMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.72), new THREE.MeshBasicMaterial({ map: createTalismanDecalTexture('极乐甘露'), transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  talMesh.position.set(0.18, 1.24, 0.415); talMesh.rotation.z = -0.14; talMesh.visible = false;
  g.add(talMesh);
  spiritOnlyOut.push(talMesh);
  return g;
}

export function createMeritStele(mats: SharedArchMaterials): THREE.Group {
  const g = new THREE.Group();
  g.userData.solidProp = '功德石碑';
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.56), mats.stonePlinth);
  base.position.y = 0.16; base.castShadow = true;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.48, 0.22), mats.stonePlinth);
  slab.position.y = 1.02; slab.castShadow = slab.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.28), mats.greyBrick);
  cap.position.y = 1.82;
  g.add(base, slab, cap);
  return g;
}
