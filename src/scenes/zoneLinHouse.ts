import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createFlagstoneGround, createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildLinHouseZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx, { brickRep: [3, 2], plasterRep: [3, 2], roofRep: [5, 2] });
  k.group.add(createFlagstoneGround(ctx.maxAnisotropy, 54, 22, 14, 5, k.wetMaterials, [0, 0, 1.5]));

  const mansion = k.add(new THREE.Group(), 0, 0, -5.8);
  k.box(10.5, 0.58, 4.8, k.mats.stonePlinth, 0, 0.29, 1.4, mansion, false, true);
  for (let i = 0; i < 3; i++) k.box(4.8 + i * 0.4, 0.18, 0.55, k.mats.stonePlinth, 0, 0.48 - i * 0.18, 3.85 + i * 0.42, mansion, false, true);
  k.box(8.6, 5.8, 4.4, k.mats.greyBrick, 0, 3.45, -0.4, mansion, true, true);

  for (const wx of [-8.6, 8.6]) {
    k.box(8.8, 4.2, 0.8, k.mats.plasterWall, wx, 2.1, 1.2, mansion, true, true);
    k.add(tiledRoof(9.0, 1.35, 0.30), wx, 4.3, 1.2, mansion);
  }
  k.box(3.4, 3.35, 0.42, k.mats.darkWood, 0, 2.25, 1.85, mansion);
  k.box(2.9, 3.05, 0.18, k.mats.lacquerRedWood, 0, 2.12, 1.92, mansion);
  for (const kx of [-0.45, 0.45]) k.add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), k.mats.bronzeMetal), kx, 1.95, 2.05, mansion);
  for (const cx of [-2.6, 2.6]) k.cyl(0.18, 0.21, 3.9, 10, k.mats.lacquerRedWood, cx, 2.5, 3.15, mansion, true);
  k.add(tiledRoof(6.8, 2.5, 0.55), 0, 4.65, 2.7, mansion);
  k.add(tiledRoof(10.2, 5.8, 1.28), 0, 6.65, -0.2, mansion);
  k.addPlaque('林 府', '民国旧宅 · 祖堂', 'goldBlack', 2.3, 0.9, 0.14, 0, 4.05, 3.15, mansion);
  k.addLantern('warmRed', true, 0.4, -2.2, 4.25, 3.55, mansion);
  k.addLantern('paleWhite', true, 2.1, 2.2, 4.25, 3.55, mansion);

  // Pair of sculpted 3D stone guardian lions
  for (const lx of [-3.2, 3.2]) {
    const lion = k.add(new THREE.Group(), lx, 0, -1.6);
    k.box(0.92, 0.72, 1.05, k.mats.stonePlinth, 0, 0.36, 0, lion, true);
    k.box(0.54, 0.62, 0.72, k.mats.stonePlinth, 0, 1.02, 0, lion, true);
    const head = k.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), k.mats.stonePlinth), 0, 1.46, 0.22, lion);
    head.castShadow = true;
    const rib = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 6, 12), k.mats.lacquerRedWood), 0, 1.24, 0.15, lion);
    rib.rotation.x = Math.PI / 2;
  }
  ctx.assetLoader.trySwapSlotWithGlb('lin_house_main', k.group, mansion);

  k.addSpiritTalismans('林氏宗祠', [[-0.85, 2.35, -3.72], [0.85, 2.35, -3.72]], 0.5, 1.1);
  k.addTrees([['cypress', -7.5, 0, -7.8], ['cypress', 7.8, 0, -7.8]]);
  k.addForegroundPillars([-7.4, 7.4], 5.2, 5.2);
  k.addMarker(0, 3.2, -2.5, 0xcf563f);
  k.addMarker(-3.2, 2.2, -1.6, 0xd8b16a);

  return {
    group: k.group,
    constrain: (p) => { if (Math.abs(Math.abs(p.x) - 3.2) < 0.72) p.z = Math.max(-0.82, p.z); },
    bounds: { minX: -10.2, maxX: 10.2, minZ: -2.2, maxZ: 3.6 },
    getGroundHeight: (x, z) => (Math.abs(x) < 2.8 && z < -0.9 ? THREE.MathUtils.clamp((-0.9 - z) * 0.45, 0, 0.56) : 0),
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed) => k.animateMarkers(elapsed, 1.35),
    dispose: () => disposeZoneGroup(k.group),
  };
}
