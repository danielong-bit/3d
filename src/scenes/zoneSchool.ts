import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createFlagstoneGround, createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildSchoolZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx, { brickRep: [4, 2.2], roofRep: [6, 2] });
  k.mats.dimWindow.emissive.setHex(0x3b634f);
  k.mats.dimWindow.emissiveIntensity = 0.32;
  k.group.add(createFlagstoneGround(ctx.maxAnisotropy, 54, 24, 14, 6, k.wetMaterials, [0, 0, 1.5]));

  // 2-story Republic brick-and-timber schoolhouse
  const school = k.add(new THREE.Group(), 1.5, 0, -6.2);
  k.box(14.6, 6.4, 4.6, k.mats.greyBrick, 0, 3.2, 0, school, true, true);
  k.box(14.9, 0.28, 4.85, k.mats.plasterWall, 0, 3.35, 0, school);
  k.add(tiledRoof(15.8, 5.8, 1.28), 0, 6.65, 0.2, school);
  k.box(2.8, 3.0, 0.6, new THREE.MeshStandardMaterial({ color: 0x0f1513, roughness: 0.95 }), 0, 1.5, 2.08, school);
  k.box(3.2, 0.32, 0.55, k.mats.darkWood, 0, 3.06, 2.25, school);
  for (const wx of [-5.2, -2.8, 2.8, 5.2]) {
    for (const wy of [1.7, 4.8]) {
      k.box(1.42, 1.52, 0.16, k.mats.darkWood, wx, wy, 2.32, school);
      k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.34), k.mats.dimWindow), wx, wy, 2.41, school);
    }
  }
  k.addPlaque('灵佛小学', '民国十八年立校', 'goldBlack', 2.8, 0.95, 0.14, 0, 4.45, 2.44, school);

  const emergencyMat = new THREE.MeshStandardMaterial({ color: 0x3be87a, emissive: 0x28d66b, emissiveIntensity: 1.6, roughness: 0.2 });
  k.box(0.62, 0.24, 0.18, emergencyMat, 0, 3.28, 2.45, school);
  const emergencyLight = k.add(new THREE.PointLight(0x32e074, 2.8, 9.0, 1.7), 0, 3.05, 2.8, school);
  ctx.assetLoader.trySwapSlotWithGlb('school_main_building', k.group, school);

  // Rusted flagpole + pennant
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x5c3c2b, roughness: 0.82, metalness: 0.55 });
  k.cyl(0.55, 0.72, 0.52, 8, k.mats.stonePlinth, -4.4, 0.26, -1.6);
  k.cyl(0.055, 0.08, 7.2, 8, rustMat, -4.4, 3.85, -1.6, k.group, true);
  const pennant = k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.62), new THREE.MeshStandardMaterial({ color: 0x6f2d28, roughness: 0.92, side: THREE.DoubleSide })), -3.82, 6.85, -1.6);

  // Western locked iron gate
  const gate = k.add(new THREE.Group(), -11.0, 0, 0.4);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2f2926, roughness: 0.75, metalness: 0.72 });
  for (const gz of [-1.7, 1.7]) k.box(0.68, 3.2, 0.68, k.mats.greyBrick, 0, 1.6, gz, gate, true);
  for (let i = -6; i <= 6; i++) k.cyl(0.032, 0.032, 2.8, 6, ironMat, 0, 1.45, i * 0.22, gate);
  k.box(0.12, 0.14, 3.0, ironMat, 0, 2.75, 0, gate);
  k.box(0.24, 0.34, 0.26, k.mats.bronzeMetal, 0.14, 1.45, 0, gate);

  k.addSpiritTalismans('禁步老宅', [[-10.75, 1.9, 0.4, 0, Math.PI / 2]], 0.45, 0.95, true);
  k.addTrees([['cypress', -8.6, 0, -5.8], ['willow', 9.8, 0, -5.4]]);
  k.addForegroundPillars([-6.8, 7.6], 5.2, 5.3);
  k.addMarker(-10.2, 2.75, 0.4, 0xcf563f);
  k.addMarker(1.5, 2.8, -2.6, 0x52c780);

  return {
    group: k.group, bounds: { minX: -11.4, maxX: 11.6, minZ: -2.3, maxZ: 3.4 }, getGroundHeight: () => 0,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed, _d, isSpirit) => {
      const flick = Math.sin(elapsed * 19) * Math.sin(elapsed * 7.3) > 0.45 ? 0.25 : 2.9;
      emergencyLight.intensity = isSpirit ? flick * 1.4 : flick;
      emergencyMat.emissiveIntensity = flick > 1 ? 1.8 : 0.3;
      pennant.rotation.y = Math.sin(elapsed * 2.5) * 0.22;
      k.animateMarkers(elapsed, 1.35);
    },
    dispose: () => disposeZoneGroup(k.group),
  };
}
