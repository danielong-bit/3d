import * as THREE from 'three';
import { createLantern, SharedArchMaterials } from './archBuilders';
import type { LanternRig } from './types';
import type { CollisionRegistry } from '../engine/CollisionRegistry';
import {
  createCrossPlaneFoliageGeometry, getFoliageTexture,
  getMossLeafTexture, getPuddleTexture, getShopBannerTexture,
} from './foliageTextures.utils';

export interface StreetPropsContext {
  group: THREE.Group;
  mats: SharedArchMaterials;
  registry: CollisionRegistry;
  lanternsOut: LanternRig[];
  getTerrainHeight: (x: number, z: number) => number;
}

export interface StreetPropsHandle {
  update: (isRain: boolean, elapsed?: number) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

// Overhead cross-street crimson/pale lantern garlands every 6.5–7.5m ("深巷一线天" oppressive canopy!)
const GARLAND_SPANS: [number, number, number, number, 'warmRed' | 'paleWhite', boolean][] = [
  [-28, 3.8, 11.8, 4.4, 'warmRed', true], [-21, 3.8, 11.8, 4.3, 'paleWhite', true],
  [-14, 3.8, 11.8, 4.5, 'warmRed', true], [-7, 3.8, 11.8, 4.4, 'warmRed', true],
  [0, 3.8, 11.8, 4.5, 'paleWhite', true], [7, 3.8, 11.8, 4.3, 'warmRed', true],
  [14, 3.8, 11.8, 4.4, 'paleWhite', true],
  // South Avenue garlands
  [-30, 24.4, 32.0, 4.3, 'warmRed', true], [-22, 24.4, 32.0, 4.4, 'paleWhite', true],
  [-14, 24.4, 32.0, 4.3, 'warmRed', true], [-6, 24.4, 32.0, 4.4, 'paleWhite', true],
  [3, 24.4, 32.0, 4.3, 'paleWhite', true], [12, 24.4, 32.0, 4.4, 'paleWhite', true],
  // Central Dark Alley & West Alley cross-spans (X-spanning cords!)
  [17.5, -3.2, 3.2, 4.2, 'warmRed', false], [21.5, -3.2, 3.2, 4.1, 'paleWhite', false],
  [15.0, -39.2, -32.8, 4.2, 'paleWhite', false], [21.0, -39.2, -32.8, 4.3, 'warmRed', false],
];

const BANNER_SPECS: [number, number, number, string, string, number][] = [
  [-26.5, 11.9, 3.9, '茶', '#631d19', -1], [-19.5, 3.6, 4.0, '酒', '#6e471c', 1],
  [-12.5, 11.9, 3.8, '面', '#253942', -1], [-6.5, 3.6, 4.1, '药', '#293c2c', 1],
  [4.5, 11.9, 3.9, '当', '#651e19', -1], [11.5, 11.9, 3.8, '纸扎', '#262b33', -1],
  [15.5, 3.4, 4.0, '香', '#6c421a', 1], [-24.5, 24.6, 3.9, '宿', '#253942', 1],
  [-10.5, 31.8, 3.9, '酒', '#631d19', -1], [5.5, 31.8, 3.8, '棺', '#22262d', -1],
  [14.5, 31.8, 3.8, '纸扎', '#2b2d34', -1], [19.5, -9.5, 3.9, '斋', '#5c261c', 1],
];

/**
 * High-performance InstancedMesh street atmosphere for the compact 116m × 88m dark Jiangnan town:
 * batched stone curbs, drainage gutters, stone palace lanterns, ceramic jars, baskets, handcarts,
 * mooring posts, cross-street crimson/pale lantern garlands, swaying banners & ink-wash foliage.
 */
export function buildStreetProps(ctx: StreetPropsContext): StreetPropsHandle {
  const { group, mats, registry, lanternsOut, getTerrainHeight } = ctx;
  const propsGroup = new THREE.Group();
  group.add(propsGroup);
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];

  // 1. Batched InstancedMesh Courtyard Connecting Walls (base + body + cap = 3 draw calls total!)
  const wallSpecs: [number, number, number, number][] = [
    [-27.5, 2.8, 4.4, 0], [-14.5, 2.8, 4.2, 0], [11.5, 2.8, 4.2, 0], [26.5, 2.8, 4.4, 0],
    [-29.5, 24.2, 4.8, 0], [-6.5, 24.2, 4.4, 0], [8.0, 24.2, 4.4, 0], [22.0, 12.2, 4.2, Math.PI * 0.5],
  ];
  const wBaseGeo = new THREE.BoxGeometry(1, 0.4, 0.56), wBodyGeo = new THREE.BoxGeometry(1, 3.1, 0.44), wCapGeo = new THREE.BoxGeometry(1, 0.22, 0.72);
  ownedGeos.push(wBaseGeo, wBodyGeo, wCapGeo);
  const wBaseInst = new THREE.InstancedMesh(wBaseGeo, mats.stonePlinth, wallSpecs.length);
  const wBodyInst = new THREE.InstancedMesh(wBodyGeo, mats.greyBrick, wallSpecs.length);
  const wCapInst = new THREE.InstancedMesh(wCapGeo, mats.roofTile, wallSpecs.length);
  wBodyInst.castShadow = true; wBodyInst.receiveShadow = true; wBaseInst.receiveShadow = true;
  wallSpecs.forEach(([wx, wz, ww, ry], i) => {
    const gy = getTerrainHeight(wx, wz);
    _dummy.rotation.set(0, ry, 0);
    _dummy.position.set(wx, gy + 0.2, wz); _dummy.scale.set(ww + 0.16, 1, 1); _dummy.updateMatrix(); wBaseInst.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(wx, gy + 1.8, wz); _dummy.scale.set(ww, 1, 1); _dummy.updateMatrix(); wBodyInst.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(wx, gy + 3.45, wz); _dummy.scale.set(ww + 0.24, 1, 1); _dummy.updateMatrix(); wCapInst.setMatrixAt(i, _dummy.matrix);
    const hw = ry === 0 ? ww * 0.5 : 0.35, hd = ry === 0 ? 0.35 : ww * 0.5;
    registry.registerExplicitBox({ minX: wx - hw, maxX: wx + hw, minZ: wz - hd, maxZ: wz + hd, minY: gy, maxY: gy + 3.6, label: '暗巷青砖墙' }, group, 3.6);
  });
  wBaseInst.instanceMatrix.needsUpdate = wBodyInst.instanceMatrix.needsUpdate = wCapInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(wBaseInst, wBodyInst, wCapInst);

  // 2. Overhead Low-Hanging Cross-Street Lantern Garlands (ZERO PointLights — pure emissive + additive halo!)
  const cordMat = new THREE.MeshBasicMaterial({ color: 0x16110e });
  const cordGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
  ownedGeos.push(cordGeo); ownedMats.push(cordMat);
  GARLAND_SPANS.forEach(([pos, a1, a2, yTop, style, alongZ], idx) => {
    const span = a2 - a1, mid = (a1 + a2) * 0.5;
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.scale.set(1, span, 1);
    if (alongZ) { cord.rotation.x = Math.PI / 2; cord.position.set(pos, yTop, mid); }
    else { cord.rotation.z = Math.PI / 2; cord.position.set(mid, yTop, pos); }
    cord.userData.skipCollider = true; propsGroup.add(cord);
    for (let k = 0; k < 2; k++) {
      const f = (k + 1) / 3;
      const { group: lg, rig } = createLantern(style, false, idx * 1.9 + k * 1.1);
      const y = yTop - Math.sin(f * Math.PI) * 0.38;
      if (alongZ) lg.position.set(pos, y, a1 + span * f);
      else lg.position.set(a1 + span * f, y, pos);
      propsGroup.add(lg); lanternsOut.push(rig);
    }
  });

  // 3. Batched InstancedMesh Curbs, Drains, Palace Lantern Posts, Jars, Baskets, Handcarts & Mooring Posts
  const curbGeo = new THREE.BoxGeometry(2.5, 0.14, 0.32), drainGeo = new THREE.BoxGeometry(2.48, 0.04, 0.22);
  const drainMat = new THREE.MeshStandardMaterial({ color: 0x181c1d, roughness: 0.92, metalness: 0.05 });
  ownedGeos.push(curbGeo, drainGeo); ownedMats.push(drainMat);
  const curbPts: [number, number][] = [];
  for (let x = -34; x <= 20; x += 2.6) if (Math.abs(x) >= 3.6) curbPts.push([x, 4.0], [x, 11.2]);
  for (let x = -34; x <= 20; x += 2.6) if (Math.abs(x) >= 3.6) curbPts.push([x, 24.4], [x, 31.6]);
  const curbInst = new THREE.InstancedMesh(curbGeo, mats.stonePlinth, curbPts.length);
  const drainInst = new THREE.InstancedMesh(drainGeo, drainMat, curbPts.length);
  curbInst.receiveShadow = true; drainInst.receiveShadow = true;
  curbPts.forEach(([x, z], i) => {
    const gy = getTerrainHeight(x, z);
    _dummy.position.set(x, gy + 0.06, z); _dummy.rotation.set(0, 0, 0); _dummy.scale.set(1, 1, 1); _dummy.updateMatrix();
    curbInst.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(x, gy + 0.015, z + (z === 4.0 || z === 24.4 ? 0.28 : -0.28)); _dummy.updateMatrix();
    drainInst.setMatrixAt(i, _dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = drainInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(curbInst, drainInst);

  // Batched Stone Palace Lantern Posts (4 InstancedMeshes total instead of 48 separate meshes!)
  const postPts: [number, number][] = [
    [-3.8, 4.0], [3.8, 4.0], [-3.8, 11.3], [3.8, 11.3], [21.6, 25.0], [21.6, 31.0],
    [32.4, 25.0], [32.4, 31.0], [19.4, -7.8], [28.6, -7.8], [19.4, -18.2], [28.6, -18.2],
  ];
  const pPedGeo = new THREE.BoxGeometry(0.46, 0.34, 0.46), pShaGeo = new THREE.BoxGeometry(0.24, 1.38, 0.24);
  const pBoxGeo = new THREE.BoxGeometry(0.36, 0.34, 0.36), pTopGeo = new THREE.CylinderGeometry(0.06, 0.42, 0.26, 4);
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe0a6, emissive: 0xff8c32, emissiveIntensity: 1.55, roughness: 0.4 });
  ownedGeos.push(pPedGeo, pShaGeo, pBoxGeo, pTopGeo); ownedMats.push(glowMat);
  const pPedInst = new THREE.InstancedMesh(pPedGeo, mats.stonePlinth, postPts.length);
  const pShaInst = new THREE.InstancedMesh(pShaGeo, mats.stonePlinth, postPts.length);
  const pBoxInst = new THREE.InstancedMesh(pBoxGeo, glowMat, postPts.length);
  const pTopInst = new THREE.InstancedMesh(pTopGeo, mats.roofTile, postPts.length);
  pShaInst.castShadow = true;
  postPts.forEach(([px, pz], i) => {
    const gy = getTerrainHeight(px, pz);
    _dummy.scale.set(1, 1, 1); _dummy.rotation.set(0, 0, 0);
    _dummy.position.set(px, gy + 0.17, pz); _dummy.updateMatrix(); pPedInst.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(px, gy + 1.03, pz); _dummy.updateMatrix(); pShaInst.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(px, gy + 1.88, pz); _dummy.updateMatrix(); pBoxInst.setMatrixAt(i, _dummy.matrix);
    _dummy.rotation.set(0, Math.PI / 4, 0); _dummy.position.set(px, gy + 2.18, pz); _dummy.updateMatrix(); pTopInst.setMatrixAt(i, _dummy.matrix);
    registry.registerExplicitBox({ minX: px - 0.32, maxX: px + 0.32, minZ: pz - 0.32, maxZ: pz + 0.32, minY: gy, maxY: gy + 2.3, label: '青石宫灯柱' });
  });
  pPedInst.instanceMatrix.needsUpdate = pShaInst.instanceMatrix.needsUpdate = pBoxInst.instanceMatrix.needsUpdate = pTopInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(pPedInst, pShaInst, pBoxInst, pTopInst);

  const addSimpleInst = (geo: THREE.BufferGeometry, mat: THREE.Material, pts: [number, number, number?][], yOff: number, cast: boolean, rotStep: number) => {
    const inst = new THREE.InstancedMesh(geo, mat, pts.length);
    inst.castShadow = cast; inst.receiveShadow = true;
    pts.forEach(([x, z, s], i) => {
      _dummy.position.set(x, getTerrainHeight(x, z) + yOff, z);
      _dummy.rotation.set(0, i * rotStep, 0); _dummy.scale.setScalar(s ?? 1); _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true; propsGroup.add(inst);
  };

  const jarGeo = new THREE.LatheGeometry([[0.15, 0], [0.27, 0.18], [0.3, 0.44], [0.23, 0.68], [0.19, 0.76]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x47281c, roughness: 0.6, metalness: 0.12 });
  const basketGeo = new THREE.CylinderGeometry(0.3, 0.23, 0.42, 8), basketMat = new THREE.MeshStandardMaterial({ color: 0x745a34, roughness: 0.9 });
  const cartGeo = new THREE.BoxGeometry(1.5, 0.56, 0.84), postWoodGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.1, 6);
  ownedGeos.push(jarGeo, basketGeo, cartGeo, postWoodGeo); ownedMats.push(jarMat, basketMat);

  addSimpleInst(jarGeo, jarMat, [
    [-28.2, 11.4, 1], [-27.5, 11.5, 0.85], [-18.4, 11.3, 1.05], [-9.6, 3.8, 1], [6.2, 11.4, 1],
    [13.4, 11.3, 0.92], [-25.5, 24.6, 1], [-12.2, 31.4, 0.94], [6.5, 31.4, 1], [18.5, 24.8, 0.95], [33.5, 31.2, 0.9],
  ], 0, true, 1.1);
  addSimpleInst(basketGeo, basketMat, [
    [-25.8, 11.4, 0.95], [-15.2, 11.3, 1], [8.4, 11.3, 0.92], [-18.2, 24.6, 1], [9.5, 24.6, 0.96], [34.5, 31.2, 1],
  ], 0.21, true, 0.7);
  addSimpleInst(cartGeo, mats.darkWood, [[-21.5, 11.1, 1], [10.4, 11.2, 1], [-15.5, 31.1, 1], [34.2, 24.8, 1]], 0.34, true, 0.12);
  addSimpleInst(postWoodGeo, mats.darkWood, [[24.2, 18], [24.2, 22], [24.2, 33], [24.2, 38], [29.8, 18], [29.8, 22], [29.8, 33], [34, 34.8], [40, 34.8]], 0.4, true, 1.0);

  // 4. Swaying Vertical Calligraphy Shop Banners (茶/药/面/酒/纸扎/当/棺/宿/斋)
  const bannerGeo = new THREE.PlaneGeometry(0.62, 1.44), poleGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.6, 5);
  ownedGeos.push(bannerGeo, poleGeo);
  const swayingBanners: { mesh: THREE.Mesh; phase: number }[] = [];
  BANNER_SPECS.forEach(([bx, bz, by, label, bgHex, dir], idx) => {
    const bMat = new THREE.MeshStandardMaterial({ map: getShopBannerTexture(label, bgHex), alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide });
    ownedMats.push(bMat);
    const pole = new THREE.Mesh(poleGeo, mats.darkWood); pole.position.set(bx, by + 0.35, bz); pole.rotation.x = dir * 0.72;
    const cloth = new THREE.Mesh(bannerGeo, bMat); cloth.position.set(bx, by - 0.14, bz + dir * 0.58);
    propsGroup.add(pole, cloth);
    swayingBanners.push({ mesh: cloth, phase: idx * 1.17 });
  });

  // 5. Batched Cross-Plane Ink-Wash Foliage (Willows, Bamboo, Pines — ZERO cones!)
  const addFoliageInst = (kind: 'willow' | 'bamboo' | 'pine', w: number, h: number, pts: [number, number, number][], registerTrunk: boolean) => {
    const geo = createCrossPlaneFoliageGeometry(w, h);
    const mat = new THREE.MeshStandardMaterial({ map: getFoliageTexture(kind), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92 });
    ownedGeos.push(geo); ownedMats.push(mat);
    const inst = new THREE.InstancedMesh(geo, mat, pts.length); inst.castShadow = true;
    pts.forEach(([x, z, sc], i) => {
      const y = getTerrainHeight(x, z);
      _dummy.position.set(x, y - 0.04, z); _dummy.rotation.set(0, (i * 1.618) % (Math.PI * 2), 0); _dummy.scale.setScalar(sc); _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      if (registerTrunk) registry.registerExplicitBox({ minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28, minY: y, maxY: y + 2.8, label: '古树树干' });
    });
    inst.instanceMatrix.needsUpdate = true; propsGroup.add(inst);
  };
  addFoliageInst('willow', 5.2, 6.4, [[23.2, 16, 1.05], [23.2, 34, 1.12], [30.8, 22, 1.05], [31.2, 35, 1.08], [44, 34, 1.05]], true);
  addFoliageInst('bamboo', 3.4, 5.4, [[-26, 20, 1], [-10, 22, 0.95], [10, 21, 1], [-44, 2, 1.05], [38, 22, 1], [-32, -16, 1]], false);
  addFoliageInst('pine', 4.6, 6.8, [[-50, 24, 1.12], [-48, -22, 1.15], [48, -4, 1.15], [52, 12, 1.2], [10, -24, 1.18], [38, -24, 1.2], [24, -42, 1.25]], false);

  // 6. Batched InstancedMesh Rain Puddles & Moss Patches
  const puddleMat = new THREE.MeshStandardMaterial({ map: getPuddleTexture(), transparent: true, opacity: 0.65, roughness: 0.08, metalness: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mossMat = new THREE.MeshStandardMaterial({ map: getMossLeafTexture(), transparent: true, opacity: 0.72, roughness: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const puddleGeo = new THREE.PlaneGeometry(3.2, 2.0), mossGeo = new THREE.PlaneGeometry(2.4, 2.4);
  puddleGeo.rotateX(-Math.PI / 2); mossGeo.rotateX(-Math.PI / 2);
  ownedMats.push(puddleMat, mossMat); ownedGeos.push(puddleGeo, mossGeo);
  addSimpleInst(puddleGeo, puddleMat, [[-24, 7.6], [-10, 8.2], [4, 7.4], [14, 7.8], [-22, 28.2], [-4, 27.6], [12, 28.2], [0, 18.2], [24, -2.5], [36, 28.0]], 0.018, false, 0.4);
  addSimpleInst(mossGeo, mossMat, [[-28, 4.4], [-14, 10.8], [6, 4.4], [16, 10.8], [-26, 24.8], [-8, 31.2], [10, 24.8], [20, -8.5], [28, -8.5]], 0.016, false, 0.9);

  return {
    update(isRain: boolean, elapsed = 0) {
      puddleMat.opacity = isRain ? 0.76 : 0.22; puddleMat.roughness = isRain ? 0.06 : 0.28;
      const swayAmp = isRain ? 0.14 : 0.075;
      for (const b of swayingBanners) {
        b.mesh.rotation.z = Math.sin(elapsed * 1.9 + b.phase) * swayAmp;
        b.mesh.rotation.x = Math.cos(elapsed * 1.35 + b.phase) * (swayAmp * 0.45);
      }
    },
    dispose() { ownedGeos.forEach((g) => g.dispose()); ownedMats.forEach((m) => m.dispose()); },
  };
}
