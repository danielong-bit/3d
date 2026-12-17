import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createZoneKit, disposeZoneGroup } from './archBuilders';

export function buildGraveyardZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx);
  const getGroundHeight = (x: number, z: number) =>
    Math.max(0, Math.sin(x * 0.22) * 0.42 + Math.cos(z * 0.35) * 0.22 + THREE.MathUtils.clamp(-z * 0.08, -0.2, 0.55) + 0.35);

  const hillGeo = new THREE.PlaneGeometry(54, 28, 42, 24);
  hillGeo.rotateX(-Math.PI / 2);
  const pos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, getGroundHeight(pos.getX(i), pos.getZ(i)));
  hillGeo.computeVertexNormals();
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2a2f2a, roughness: 0.94, metalness: 0.04 });
  k.wetMaterials.push(soilMat);
  const terrain = k.add(new THREE.Mesh(hillGeo, soilMat));
  terrain.receiveShadow = true;

  // 4 Master Zhijing wooden nameless tablets + pale lanterns
  [-2.4, -0.8, 0.8, 2.4].forEach((tx, idx) => {
    const ty = getGroundHeight(tx, -2.3);
    const tab = k.box(0.32, 1.05, 0.09, k.mats.darkWood, tx, ty + 0.52, -2.3, k.group, true);
    tab.rotation.z = (idx - 1.5) * 0.05;
    k.cyl(0.035, 0.045, 2.6, 6, k.mats.darkWood, tx + 0.38, ty + 1.3, -2.6);
    k.addLantern('paleWhite', idx === 1 || idx === 2, idx * 1.4, tx + 0.38, ty + 2.55, -2.45);
  });

  // Staggered tombstones + burial mounds
  for (const [gx, gz, rot] of [
    [-7.8, -1.8, 0.14], [-6.1, -3.5, -0.09], [-4.5, -1.5, 0.07], [4.4, -2.0, -0.11],
    [5.8, -3.8, 0.15], [8.2, -1.9, -0.08], [-3.2, -5.2, 0.06], [2.6, -5.4, -0.12],
  ]) {
    const gy = getGroundHeight(gx, gz);
    const mound = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), soilMat), gx, gy + 0.12, gz - 0.55);
    mound.scale.set(1.15, 0.45, 1.3);
    const stone = k.box(0.62, 1.38, 0.2, k.mats.stonePlinth, gx, gy + 0.65, gz, k.group, true, true);
    stone.rotation.z = rot;
  }

  // Gnarled twisted dead trees
  const branches: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(0.1, 2.2, 0), new THREE.Vector3(1.5, 3.4, 0.3)],
    [new THREE.Vector3(-0.15, 2.7, -0.1), new THREE.Vector3(-1.6, 4.1, -0.2)],
    [new THREE.Vector3(0.05, 3.6, 0), new THREE.Vector3(1.1, 5.1, -0.3)],
  ];
  const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, 1.4, 0.1), new THREE.Vector3(-0.2, 2.9, -0.15), new THREE.Vector3(0.15, 4.4, 0.1)]);
  for (const [x, z, sc] of [[-7.2, -4.8, 1.15], [5.4, -5.6, 1.05], [-1.8, -6.8, 0.95]]) {
    const dt = k.add(new THREE.Group(), x, getGroundHeight(x, z), z);
    dt.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.22, 6, false), k.mats.darkWood);
    trunk.castShadow = true; dt.add(trunk);
    for (const [a, b] of branches) {
      const mid = a.clone().lerp(b, 0.5); mid.y += 0.35;
      dt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 8, 0.085, 5, false), k.mats.darkWood));
    }
  }

  // Abandoned charnel house silhouette
  const yizhuang = k.add(new THREE.Group(), 8.6, getGroundHeight(8.6, -7.8), -7.8);
  k.box(5.6, 3.4, 3.8, k.mats.greyBrick, 0, 1.7, 0, yizhuang);
  const yRoof = k.add(tiledRoof(6.6, 4.6, 1.01), 0, 3.55, 0, yizhuang);
  yRoof.rotation.z = -0.06;
  ctx.assetLoader.trySwapSlotWithGlb('graveyard_charnel_house', k.group, yizhuang);

  k.addSpiritTalismans('魂归无处', [-4.5, 0, 4.4].map((tx) => [tx, getGroundHeight(tx, -2.5) + 1.8, -2.5] as [number, number, number]), 0.42, 0.88, true);
  k.addForegroundPillars([-8.0, 8.2], 4.8, 4.9, (fx) => getGroundHeight(fx, 4.9));
  k.addMarker(0, getGroundHeight(0, -2.2) + 2.35, -2.2, 0xcf563f);
  k.addMarker(6.4, getGroundHeight(6.4, -2.6) + 2.1, -2.6, 0x9fb8c9);

  return {
    group: k.group, bounds: { minX: -11.4, maxX: 11.4, minZ: -2.1, maxZ: 3.1 }, getGroundHeight,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed) => k.animateMarkers(elapsed, 1.35),
    dispose: () => disposeZoneGroup(k.group),
  };
}
