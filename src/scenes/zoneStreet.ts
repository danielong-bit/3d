import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import {
  createFlagstoneGround, createJiangnanShopBuilding, createMeritStele,
  createVendingMachine, createZoneKit, disposeZoneGroup,
} from './archBuilders';

export function buildStreetZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx);
  k.group.add(createFlagstoneGround(ctx.maxAnisotropy, 66, 22, 16, 5, k.wetMaterials, [0, 0, 1.5]));
  k.box(46, 0.16, 2.2, k.mats.stonePlinth, 0, 0.08, -3.5, k.group, false, true);

  const shop = (x: number, z: number, glb: string | null, opts: Omit<Parameters<typeof createJiangnanShopBuilding>[1], 'maxAnisotropy' | 'lanternsOut'>) => {
    const b = k.add(createJiangnanShopBuilding(k.mats, { ...opts, maxAnisotropy: ctx.maxAnisotropy, lanternsOut: k.lanterns }), x, 0, z);
    if (glb) ctx.assetLoader.trySwapSlotWithGlb(glb, k.group, b);
    return b;
  };

  shop(-7.6, -6.2, 'street_baicaotang', { width: 6.4, height: 5.4, depth: 4.2, wallStyle: 'plaster', signTitle: '百草堂', signSubtitle: '古镇老字号 · 安神续香', signStyle: 'goldBlack', lanternStyle: 'warmRed', warmWindows: true, withLight: true, phaseSeed: 0.3 });
  k.add(createMeritStele(k.mats), -9.8, 0, -2.9);
  k.addMarker(-9.8, 2.25, -2.9, 0xe0bd78);

  shop(-1.3, -6.1, 'street_noodle_shop', { width: 5.4, height: 4.9, depth: 4.0, wallStyle: 'greyBrick', signTitle: '赵记茶面', signSubtitle: '阳春面 · 笋干热茶', signStyle: 'goldBlack', lanternStyle: 'warmRed', warmWindows: true, withLight: false, phaseSeed: 1.7 });
  const stall = k.add(new THREE.Group(), -2.2, 0, -3.2);
  k.box(2.1, 0.92, 0.82, k.mats.darkWood, 0, 0.46, 0, stall, true);
  const chalk = k.addPlaque('学堂娃赊面免钱', '民国廿三年秋 · 赵守仁', 'chalkboard', 1.15, 0.72, 0.08, 0, 1.263, 0.28, stall);
  chalk.rotation.x = -0.14;
  k.addMarker(-2.2, 2.25, -2.9, 0xe0bd78);

  // Recessed dark brick alleyway + niche
  k.box(3.4, 5.4, 0.5, k.mats.greyBrick, 3.1, 2.7, -5.8, k.group, false, true);
  k.box(1.3, 1.65, 0.36, k.mats.stonePlinth, 3.1, 1.55, -5.45);
  k.box(0.95, 1.3, 0.14, new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.95 }), 3.1, 1.55, -5.32);
  k.box(3.6, 1.1, 1.6, k.mats.greyBrick, 3.1, 4.65, -4.4, k.group, true);
  k.box(3.32, 3.26, 0.58, k.mats.greyBrick, 6.17, 1.63, -5.74, k.group, false, true);
  k.add(tiledRoof(3.55, 1.33, 0.46), 6.17, 3.32, -5.74);

  k.addSpiritTalismans('镇煞封印', [[2.55, 2.1, -5.24, 0.08], [3.1, 2.85, -5.24, 0.02], [10.6, 1.85, -3.95, 0]], 0.46, 0.98);
  k.addSpiritTalismans('幽冥名册', [[3.65, 1.95, -5.24, -0.1]], 0.45, 0.95);
  k.addMarker(3.1, 2.5, -3.4, 0xcf563f);

  k.add(createVendingMachine(ctx.maxAnisotropy, k.spiritOnlyObjects), 6.7, 0.16, -3.6);

  shop(10.6, -6.2, 'street_paper_shop_back', { width: 6.2, height: 5.5, depth: 4.2, wallStyle: 'greyBrick', signTitle: '往生纸扎', signSubtitle: '后巷偏门 · 闲人免进', signStyle: 'whiteFuneral', lanternStyle: 'paleWhite', warmWindows: false, withLight: true, phaseSeed: 2.9 });
  k.addMarker(10.6, 2.75, -3.4, 0x9fb8c9);

  shop(-14.6, -6.4, null, { width: 5.8, height: 5.0, depth: 4.0, wallStyle: 'greyBrick', warmWindows: true, recessedDoor: false, phaseSeed: 4.1 });
  shop(17.2, -6.5, null, { width: 5.8, height: 5.2, depth: 4.0, wallStyle: 'plaster', warmWindows: false, recessedDoor: false, lanternStyle: 'paleWhite', phaseSeed: 5.3 });

  k.addTrees([['cypress', -12.2, 0, -9.8], ['willow', 14.8, 0, -9.5]]);
  k.addForegroundPillars([-11.0, -3.6, 5.2, 13.4], 5.4, 5.15);
  k.box(34, 0.32, 0.38, k.mats.darkWood, 1.2, 8.3, 5.15);

  return {
    group: k.group, bounds: { minX: -12.6, maxX: 13.0, minZ: -2.55, maxZ: 3.3 },
    getGroundHeight: (_x, z) => (z < -2.35 ? 0.14 : 0),
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed) => k.animateMarkers(elapsed, 1.4),
    dispose: () => disposeZoneGroup(k.group),
  };
}
