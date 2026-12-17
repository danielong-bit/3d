import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createFlagstoneGround, createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildMysteryHouseZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx, { brickRep: [3, 2.4], roofRep: [5, 2] });
  k.group.add(createFlagstoneGround(ctx.maxAnisotropy, 52, 22, 14, 5, k.wetMaterials, [0, 0, 1.5]));

  const mansion = k.add(new THREE.Group(), -1.5, 0, -6.2);
  k.box(11.6, 0.62, 5.8, k.mats.stonePlinth, 0, 0.31, 0.6, mansion, false, true);
  k.box(10.8, 6.8, 4.8, k.mats.greyBrick, 0, 4.0, 0, mansion, true, true);
  k.box(2.6, 3.1, 0.85, new THREE.MeshStandardMaterial({ color: 0x0b0909, roughness: 0.98 }), 0, 2.15, 2.1, mansion);
  k.box(11.2, 0.28, 1.8, k.mats.stonePlinth, 0, 3.85, 2.95, mansion, true);

  [-4.6, -2.0, 2.0, 4.6].forEach((cx, i) => {
    const h = i === 3 ? 2.1 : 3.25;
    const col = k.cyl(0.18, 0.21, h, 8, k.mats.darkWood, cx, 0.62 + h / 2, 3.5, mansion, true);
    if (i === 3) col.rotation.z = 0.08;
  });
  for (const wx of [-3.4, 0, 3.4]) k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.45), k.mats.dimWindow), wx, 5.4, 2.42, mansion);
  k.add(tiledRoof(12.2, 6.4, 1.41), 0, 7.65, 0.3, mansion);

  // Gnarled dry vines across mansion facade
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b2e22, roughness: 0.96 });
  for (let v = 0; v < 9; v++) {
    const pts = Array.from({ length: 6 }, (_, s) => new THREE.Vector3(-4.8 + v * 1.15 + Math.sin(s * 1.3 + v) * 0.45, 0.6 + s * 1.25, 2.55 + Math.cos(s + v) * 0.14));
    mansion.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.065, 5, false), vineMat));
  }
  k.addLantern('templeGold', true, 1.2, -1.3, 3.65, 3.2, mansion);
  ctx.assetLoader.trySwapSlotWithGlb('mystery_house_main', k.group, mansion);

  k.addSpiritTalismans('极乐在心', [[-4.7, 2.75, -2.55], [-1.5, 2.75, -2.55], [1.7, 2.75, -2.55]], 0.54, 1.12);
  k.addTrees([['cypress', -9.0, 0, -4.6], ['cypress', 6.6, 0, -5.0], ['cypress', 9.2, 0, -3.8]]);
  k.addForegroundPillars([-7.2, 6.8], 5.1, 5.2);
  k.addMarker(-1.5, 2.85, -2.4, 0xe5a25c);
  k.addMarker(4.2, 2.2, -1.8, 0x9fb8c9);

  return {
    group: k.group, bounds: { minX: -9.8, maxX: 10.6, minZ: -2.2, maxZ: 3.3 }, getGroundHeight: () => 0,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed) => k.animateMarkers(elapsed, 1.35),
    dispose: () => disposeZoneGroup(k.group),
  };
}
