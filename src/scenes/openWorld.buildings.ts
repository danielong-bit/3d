import * as THREE from 'three';
import { createJiangnanShopBuilding, createLantern, SharedArchMaterials } from './archBuilders';
import { tiledRoof } from './craft';
import type { LanternRig } from './types';
import type { CollisionRegistry } from '../engine/CollisionRegistry';
import { getOpenWorldTerrainHeight } from '../data/openWorld.data';
import { createCrossPlaneFoliageGeometry, getFoliageTexture } from './foliageTextures.utils';
import { FourSidedHouseSpec, TOWN_DECORATIVE_HOUSES } from './openWorld.houses.data';

export type { FourSidedHouseSpec };

export interface BuildingBuildContext {
  group: THREE.Group;
  mats: SharedArchMaterials;
  maxAnisotropy: number;
  lanternsOut: LanternRig[];
  registry: CollisionRegistry;
}

/**
 * Adds a solid 4-sided 2-story Jiangnan timber building with zero PointLights
 * (emissive windows + warm ground light pool + lanterns) and auto-Box3 collider.
 */
export function addFourSidedBuilding(ctx: BuildingBuildContext, spec: FourSidedHouseSpec): void {
  const gy = getOpenWorldTerrainHeight(spec.x, spec.z);
  const b = createJiangnanShopBuilding(ctx.mats, {
    width: spec.w, height: spec.h, depth: spec.d, wallStyle: spec.wallStyle,
    stories: spec.stories, horseHeadGables: spec.horseHeadGables,
    signTitle: spec.signTitle, signSubtitle: spec.signSubtitle,
    lanternStyle: spec.lanternStyle ?? 'warmRed', warmWindows: spec.warmWindows ?? true,
    withLight: false, maxAnisotropy: ctx.maxAnisotropy, lanternsOut: ctx.lanternsOut,
    phaseSeed: spec.x * 0.37 + spec.z * 0.21,
  });

  const winMat = spec.warmWindows !== false ? ctx.mats.warmWindow : ctx.mats.dimWindow;
  const backWin = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.5, spec.w * 0.36), 1.12, 0.12), ctx.mats.darkWood);
  backWin.position.set(0, spec.h - 1.0, -spec.d / 2 - 0.04);
  const backPane = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.25, spec.w * 0.3), 0.94), winMat);
  backPane.position.set(0, spec.h - 1.0, -spec.d / 2 - 0.11); backPane.rotation.y = Math.PI;
  b.add(backWin, backPane);

  b.position.set(spec.x, gy, spec.z);
  b.rotation.y = spec.rotY;
  ctx.group.add(b);
  ctx.registry.registerSolidCollider(b, 0.14, spec.signTitle ?? '水乡民居', {
    addOccluder: true, occluderParent: ctx.group, ignoreRoofEaves: true,
  });
}

export function buildDecorativeTownBuildings(ctx: BuildingBuildContext): void {
  for (const h of TOWN_DECORATIVE_HOUSES) addFourSidedBuilding(ctx, h);

  // Roadside Earth Shrine (土地石龛) near Archway-Lin House corner
  const shrine = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.0), ctx.mats.stonePlinth); base.position.y = 0.65;
  const roof = tiledRoof(1.9, 1.4, 0.5); roof.position.y = 1.35; roof.userData.isRoofEave = true;
  shrine.add(base, roof); shrine.position.set(-34, 0, 32.2); ctx.group.add(shrine);
  ctx.registry.registerSolidCollider(shrine, 0.12, '土地石龛', { ignoreRoofEaves: true });

  // Bamboo canal corridor (临河竹廊) along west bank of Qingwu Canal (x=23.6)
  const corr = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.7, 6), ctx.mats.darkWood);
    p.position.set(23.6, 1.35, 14.5 + i * 2.8); corr.add(p);
    ctx.registry.registerExplicitBox({ minX: 23.4, maxX: 23.8, minZ: 14.3 + i * 2.8, maxZ: 14.7 + i * 2.8, maxY: 2.7, label: '竹廊立柱' });
  }
  const cRoof = tiledRoof(2.0, 9.6, 0.5); cRoof.position.set(23.6, 2.7, 18.7); corr.add(cRoof);
  ctx.group.add(corr);
}

/** Builds the 6 interactive 3D leisure spots aligned to the compact 116m × 88m dark alleys */
export function buildLeisureStreetProps(ctx: BuildingBuildContext): void {
  const { group, mats, lanternsOut, registry } = ctx;

  // 1. 荒废测字算命摊 (7.5, 11.4)
  const fort = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 0.9), mats.darkWood); table.position.y = 0.43;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.36, 8), mats.bronzeMetal); tube.position.set(0.35, 1.02, 0.1);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.1, 6), mats.darkWood); pole.position.set(-0.78, 1.55, -0.32);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.35), new THREE.MeshStandardMaterial({ color: 0xcfc4ad, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(-0.48, 2.3, -0.32);
  fort.add(table, tube, pole, flag); fort.position.set(7.5, 0, 11.4); group.add(fort);
  registry.registerSolidCollider(fort, 0.10, '算命摊');

  // 2. 老式民国绿邮筒 (-12.5, 11.4)
  const post = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x1d4b33, roughness: 0.55, metalness: 0.3 });
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.35, 10), greenMat); pBody.position.y = 0.68;
  const pCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), greenMat); pCap.position.y = 1.35;
  post.add(pBody, pCap); post.position.set(-12.5, 0, 11.4); group.add(post);
  registry.registerSolidCollider(post, 0.10, '绿邮筒');

  // 3. 古旧木戏台 (16.5, 6.2)
  const stage = new THREE.Group();
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x621c19, roughness: 0.68 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 4.2), mats.stonePlinth); deck.position.y = 0.43;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.52, 10), crimsonMat); drum.rotation.z = Math.PI * 0.5; drum.position.set(0, 1.34, 0.8);
  for (const sx of [-2.2, 2.2]) for (const sz of [-1.7, 1.7]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 6), crimsonMat); col.position.set(sx, 2.65, sz); stage.add(col);
  }
  const sRoof = tiledRoof(6.2, 5.2, 1.25); sRoof.position.y = 4.45; sRoof.userData.isRoofEave = true;
  const { group: sl, rig: slRig } = createLantern('warmRed', false, 1.8); sl.position.set(-2.0, 4.0, 1.9); lanternsOut.push(slRig);
  stage.add(deck, drum, sRoof, sl); stage.position.set(16.5, 0, 6.2); group.add(stage);
  registry.registerSolidCollider(stage, 0.14, '古旧木戏台', { addOccluder: true, occluderParent: group, ignoreRoofEaves: true });

  // 4. 民国杂货小铺与老式糖画摊 (-11.5, 19.2)
  const sugar = new THREE.Group();
  const cart = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 1.0), mats.darkWood); cart.position.y = 0.45;
  const canopy = tiledRoof(2.5, 1.5, 0.42); canopy.position.y = 2.2; canopy.userData.isRoofEave = true;
  for (const sx of [-0.9, 0.9]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.15, 6), mats.darkWood); st.position.set(sx, 1.08, 0); sugar.add(st); }
  const pinwheel = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xb8382d, roughness: 0.55 })); pinwheel.position.set(0.6, 1.4, 0.3);
  sugar.add(cart, canopy, pinwheel); sugar.position.set(-11.5, 0, 19.2); group.add(sugar);
  registry.registerSolidCollider(sugar, 0.12, '糖画摊', { ignoreRoofEaves: true });

  // 5. 街道公告栏 (-2.0, 11.6)
  const board = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.16), mats.darkWood); panel.position.y = 1.6;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xcbc0a9, roughness: 0.94, side: THREE.DoubleSide })); paper.position.set(0, 1.6, 0.09);
  const bRoof = tiledRoof(2.7, 0.7, 0.3); bRoof.position.y = 2.38; bRoof.userData.isRoofEave = true;
  for (const sx of [-1.02, 1.02]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.16), mats.darkWood); leg.position.set(sx, 1.18, 0); board.add(leg); }
  board.add(panel, paper, bRoof); board.position.set(-2.0, 0, 11.6); group.add(board);
  registry.registerSolidCollider(board, 0.10, '街道公告栏', { ignoreRoofEaves: true });

  // 6. 运河边垂柳石凳 (22.8, 22.5)
  const bench = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.54), mats.stonePlinth); seat.position.y = 0.52;
  for (const sx of [-0.6, 0.6]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.46), mats.stonePlinth); leg.position.set(sx, 0.24, 0); bench.add(leg); }
  bench.add(seat); bench.position.set(22.8, 0, 22.5); group.add(bench);
  registry.registerSolidCollider(bench, 0.10, '垂柳石凳');

  const willowGeo = createCrossPlaneFoliageGeometry(4.6, 5.8);
  const willowMat = new THREE.MeshStandardMaterial({ map: getFoliageTexture('willow'), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 });
  const willowMesh = new THREE.Mesh(willowGeo, willowMat);
  willowMesh.position.set(21.8, -0.02, 22.0); willowMesh.castShadow = true;
  group.add(willowMesh);
}
