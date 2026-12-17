import * as THREE from 'three';
import { gateCarvings, tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createSignboardTexture } from '../engine/proceduralTextures';
import { createFlagstoneGround, createMeritStele, createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildArchwayZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx);
  k.mats.stonePlinth.color.setHex(0x29282b);
  k.group.add(createFlagstoneGround(ctx.maxAnisotropy, 58, 18, 15, 5, k.wetMaterials, [0, 0, 1]));

  k.addTrees([
    ['willow', -6.6, 0, -4.8, 1.22, -6.6 * 0.56], ['willow', 7.35, 0, -4.77, 1.35, 7.35 * 0.56],
    ['cypress', -9.54, 0, -6.37, 0.98, -9.54 * 0.56], ['cypress', 9.8, 0, -5.69, 1.04, 9.8 * 0.56],
  ]);
  for (const s of [-1, 1]) {
    const w = k.add(new THREE.Group(), s * 8.21, 0, -4.92);
    w.rotation.y = s * 0.448;
    k.box(9.25, 1.32, 0.46, k.mats.greyBrick, 0, 0.65, 0, w, false, true);
    k.add(tiledRoof(9.46, 0.93, 0.28), 0, 1.37, 0, w);
  }

  // Grand 3-bay memorial archway
  const archway = k.add(new THREE.Group(), 0, 0, -2.8);
  [-3.8, -1.7, 1.7, 3.8].forEach((px, i) => {
    const h = i === 1 || i === 2 ? 6.2 : 4.8;
    k.box(0.75, 0.95, 0.95, k.mats.stonePlinth, px, 0.475, 0, archway, true);
    k.cyl(0.19, 0.23, h, 10, k.mats.lacquerRedWood, px, h / 2 + 0.8, 0, archway, true);
  });
  k.box(4.2, 0.42, 0.48, k.mats.darkWood, 0, 5.2, 0, archway);
  k.add(tiledRoof(5.2, 2.2, 0.87), 0, 6.75, 0, archway);
  for (const sx of [-2.75, 2.75]) {
    k.box(2.4, 0.34, 0.42, k.mats.darkWood, sx, 4.15, 0, archway);
    k.add(tiledRoof(2.98, 1.75, 0.66), sx, 5.3, 0, archway);
  }
  k.addPlaque('极乐灵佛', '百年古镇 · 许愿胜境', 'crimsonTemple', 2.9, 1.05, 0.16, 0, 5.85, 0.28, archway, 0xffc693);
  [-1.7, 1.7].forEach((lx, i) => k.addLantern('warmRed', true, i * 1.5, lx, 4.85, 0.52, archway));
  archway.add(gateCarvings());
  archway.scale.y = 0.74;
  ctx.assetLoader.trySwapSlotWithGlb('archway_main', k.group, archway);

  k.add(createMeritStele(k.mats), -4.2, 0, -2.2);
  k.addMarker(-4.2, 2.25, -2.2, 0xe0bd78);

  // Flickering broken tourist check-in sign
  const signG = k.add(new THREE.Group(), 4.4, 0, -2.1);
  k.cyl(0.06, 0.06, 2.2, 8, new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.7, roughness: 0.4 }), 0, 1.1, 0, signG);
  const cTex = createSignboardTexture('安乐镇打卡点', '网红许愿圣地 · 祈福必灵', 'goldBlack', ctx.maxAnisotropy);
  const checkinMat = new THREE.MeshStandardMaterial({ map: cTex, emissive: 0xd99e4e, emissiveMap: cTex, emissiveIntensity: 0.45, roughness: 0.35 });
  const cBoard = k.box(1.75, 1.05, 0.14, checkinMat, 0, 1.78, 0.08, signG, true);
  cBoard.rotation.z = -0.07;
  k.addMarker(4.4, 2.7, -2.0, 0xcf563f);
  k.addSpiritTalismans('有来无回', [[4.4, 1.8, -1.94]], 0.55, 1.08);

  // Western mist barrier
  const curtain = new THREE.PlaneGeometry(14, 8.5, 16, 18);
  const uv = curtain.getAttribute('uv');
  const colors: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    colors.push(1, 1, 1, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * (0.85 + 0.15 * Math.sin(u * 25 + 11 * v)));
  }
  curtain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const fogWallMat = new THREE.MeshBasicMaterial({ color: 0xaab4bc, transparent: true, opacity: 0.48, vertexColors: true, depthWrite: false, side: THREE.DoubleSide });
  const fogCurtains = [0, 1, 2].map((i) => {
    const m = k.add(new THREE.Mesh(curtain, fogWallMat), -11.6 - i * 0.9, 3.2, 0.5);
    m.rotation.y = Math.PI / 2;
    return m;
  });

  k.addForegroundPillars([-7.2, 6.8], 5.0, 5.2);

  return {
    group: k.group, bounds: { minX: -11.0, maxX: 11.4, minZ: -1.9, maxZ: 3.3 }, getGroundHeight: () => 0,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed, _d, isSpirit) => {
      checkinMat.emissiveIntensity = isSpirit ? 0.18 : Math.sin(elapsed * 23) > 0.75 ? 0.12 : 0.65;
      fogWallMat.color.setHex(isSpirit ? 0x3b1218 : 0xb5bfc7);
      fogCurtains.forEach((c, i) => { c.position.z = 0.5 + Math.sin(elapsed * 0.6 + i) * 0.45; });
      k.animateMarkers(elapsed, 1.3);
    },
    dispose: () => disposeZoneGroup(k.group),
  };
}
