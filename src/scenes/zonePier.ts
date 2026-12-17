import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createCanalWaterTextures, createFlagstoneTextures, createLatticeWindowTexture } from '../engine/proceduralTextures';
import { createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildPierZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx);

  // Fast procedural canal water (replaces slow 12,000-fillRect canvas loop!)
  const wTex = createCanalWaterTextures(ctx.maxAnisotropy);
  wTex.map.repeat.set(8, 4); wTex.normalMap?.repeat.set(8, 4);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex.map, normalMap: wTex.normalMap, normalScale: new THREE.Vector2(0.85, 0.85), color: 0x15252c, emissive: 0x0a1419, roughness: 0.14, metalness: 0.52 });
  const water = k.add(new THREE.Mesh(new THREE.PlaneGeometry(60, 28), waterMat), 0, -0.38, -8.5);
  water.rotation.x = -Math.PI / 2;

  const fl = createFlagstoneTextures(ctx.maxAnisotropy);
  for (const t of [fl.map, fl.bumpMap, fl.roughnessMap]) t?.repeat.set(14, 5);
  const dockMat = new THREE.MeshStandardMaterial({ map: fl.map, bumpMap: fl.bumpMap, bumpScale: 0.06, roughnessMap: fl.roughnessMap, roughness: 0.76, metalness: 0.1 });
  k.wetMaterials.push(dockMat);
  k.box(36, 1.2, 8.2, dockMat, 0, -0.6, 2.2, k.group, false, true);

  // Instanced timber plank wharf + hemp ropes + mooring piles
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.317, 0.22, 3.6), k.mats.darkWood, 44);
  const mtx = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < 44; i++) {
    planks.setMatrixAt(i, mtx.makeTranslation(-5.92 + i * 0.328, -0.058 + 0.007 * Math.sin(i * 7), -2.5));
    planks.setColorAt(i, col.setScalar(0.72 + 0.11 * (i % 6)));
  }
  planks.receiveShadow = planks.castShadow = true;
  k.group.add(planks);

  const hemp = new THREE.MeshStandardMaterial({ color: 0x86694a, roughness: 0.88 });
  for (const x of [-11.1, -9.4, -7.7, -6, 8.4, 10.1, 11.8]) {
    k.cyl(0.09, 0.13, 2.4, 10, k.mats.darkWood, x, -0.24, -1.96);
    for (let i = 0; i < 3; i++) {
      const tie = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 5, 12), hemp), x, 0.59 + i * 0.042, -1.96);
      tie.rotation.x = 1.57;
    }
    if (x !== -6 && x !== 11.8) {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.64, -1.96), new THREE.Vector3(x + 0.85, 0.18, -1.92), new THREE.Vector3(x + 1.7, 0.64, -1.96));
      k.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.026, 6, false), hemp));
    }
  }
  for (let px = -4.8; px <= 7.8; px += 2.1) k.cyl(0.14, 0.16, 2.4, 8, k.mats.darkWood, px, -0.4, -4.1, k.group, true);

  // Moored black-awning wooden boat
  const boat = k.add(new THREE.Group(), 3.2, -0.25, -5.8);
  k.box(4.4, 0.48, 1.38, k.mats.darkWood, 0, 0, 0, boat, true);
  for (const bx of [-2.4, 2.4]) {
    const prow = k.add(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.0, 4), k.mats.darkWood), bx, 0.12, 0, boat);
    prow.rotation.set(0, Math.PI / 4, bx > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  const awning = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.2, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.92 })), -0.1, 0.25, 0, boat);
  awning.rotation.z = Math.PI / 2; awning.scale.set(1.37, 1.19, 1); awning.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const rib = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.769, 0.027, 5, 26, Math.PI), hemp), -1.4 + i * 0.52, 0.25, 0, boat);
    rib.rotation.y = Math.PI / 2; rib.scale.y = 1.37;
  }
  k.cyl(0.032, 0.04, 1.79, 8, k.mats.darkWood, 1.84, 1.05, 0, boat);
  k.box(0.53, 0.055, 0.055, k.mats.darkWood, 2, 1.88, 0, boat);
  k.box(4.6, 0.085, 0.1, hemp, 0, 0.24, 0.68, boat);
  k.addLantern('warmRed', true, 0.7, 2.1, 1.88, 0, boat);
  ctx.assetLoader.trySwapSlotWithGlb('pier_boat', k.group, boat);

  // Dim yellow old ticket booth
  const booth = k.add(new THREE.Group(), -4.6, 0, -2.9);
  const bBox = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material = k.mats.darkWood) => k.box(w, h, d, m, x, y, z, booth, true);
  bBox(0, 1.375, 0, 2.6, 2.75, 2.2);
  k.add(tiledRoof(3.95, 3.75, 0.89), 0, 2.8, 0, booth);
  k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.85), k.mats.warmWindow), 0, 1.55, 1.12, booth);
  k.add(new THREE.PointLight(0xffb859, 2.2, 8.0, 1.7), 0, 1.7, 1.6, booth);
  k.addPlaque('灵佛渡口', '售票处 · 民国廿六年', 'goldBlack', 2.1, 0.68, 0.1, 0, 2.45, 1.16, booth);
  bBox(0, 2.72, 0.07, 3.45, 0.19, 2.95);
  bBox(0, 0.16, 0.12, 2.94, 0.31, 2.64, k.mats.greyBrick);
  bBox(0, 1.07, 1.32, 2.63, 0.105, 0.56);
  bBox(0, 1.015, 1.52, 2.53, 0.034, 0.04, k.mats.bronzeMetal);
  for (const dir of [-1, 1]) {
    const x = dir * 1.31;
    bBox(x, 1.4, 1.44, 0.15, 2.8, 0.16, k.mats.lacquerRedWood);
    bBox(x, 0.17, 1.44, 0.26, 0.34, 0.26, k.mats.stonePlinth);
    for (let i = 0; i < 3; i++) bBox(x, 2.48 + i * 0.09, 1.44, 0.26 + 0.22 * i, 0.09, 0.27 + 0.13 * i);
    bBox(dir * 0.86, 1.55, 1.113, 0.45, 0.86, 0.01, k.mats.warmWindow);
    k.addLantern('warmRed', false, dir, 1.65 * dir, 2.85, 1.37, booth, 0.82);
  }
  const tag = k.addPlaque('船 票', '每位铜元二枚', 'goldBlack', 0.63, 0.38, 0.031, -0.62, 0.71, 1.21, booth);
  tag.rotation.z = 0.075;
  k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.58), new THREE.MeshStandardMaterial({ map: createLatticeWindowTexture(ctx.maxAnisotropy, true), emissive: 0xaa5611, emissiveIntensity: 0.37 })), 0, 1.45, 1.132, booth);
  ctx.assetLoader.trySwapSlotWithGlb('pier_ticket_booth', k.group, booth);

  k.addSpiritTalismans('摆渡无归', [[-1.8, 1.1, -6.4], [3.2, 1.35, -6.4], [7.0, 1.6, -6.4]], 0.45, 0.92, true);
  for (const x of [-10.8, 10.8]) {
    k.box(9.5, 1.4, 3.3, k.mats.greyBrick, x, -0.72, -3.5);
    k.box(9.6, 0.12, 3.3, k.mats.stonePlinth, x, -0.04, -3.5);
  }
  k.addTrees([['willow', -8.6, -0.035, -2.87], ['willow', -11.5, -0.035, -4.2, 0.8], ['willow', 9.4, -0.035, -4.2, 0.8]]);
  k.addMarker(-4.6, 4.06, -1.8, 0xe0bd78);

  return {
    group: k.group, bounds: { minX: -10.8, maxX: 10.8, minZ: -3.2, maxZ: 3.1 },
    constrain: (p) => {
      p.z = Math.max(p.x < -2.95 || p.x > 7.94 ? -1.52 : -3.2, p.z);
      if (Math.abs(p.x + 4.6) < 1.7) p.z = Math.max(p.z, -0.98);
    },
    getGroundHeight: (x, z) => (x >= -6.07 && x <= 8.32 && z < -0.7 ? 0.054 : 0),
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed, _d, isSpirit) => {
      boat.position.y = -0.25 + Math.sin(elapsed * 1.45) * 0.06;
      boat.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
      wTex.map.offset.set(elapsed * 0.012, 0.035 * Math.sin(elapsed * 0.67));
      wTex.normalMap?.offset.copy(wTex.map.offset);
      waterMat.color.setHex(isSpirit ? 0x1c1116 : 0x15252c);
      k.animateMarkers(elapsed, 1.3);
    },
    dispose: () => disposeZoneGroup(k.group),
  };
}
