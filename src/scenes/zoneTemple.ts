import * as THREE from 'three';
import { tiledRoof } from './craft';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createFlagstoneTextures, createPixelSmokeTexture } from '../engine/proceduralTextures';
import { createZoneKit, disposeZoneGroup } from './archBuilders';
import { getGroundAoTexture } from './groundDecals.utils';

function buildEmbeddedMoonGateWall(
  wallMat: THREE.Material,
  stoneMat: THREE.Material,
  _roofMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  // Solid rectangular ancient courtyard wall (5.8m wide x 4.4m tall) with a carved circular moon opening (r=1.45m)
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-2.9, 0); wallShape.lineTo(2.9, 0); wallShape.lineTo(2.9, 4.4); wallShape.lineTo(-2.9, 4.4); wallShape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 1.55, 1.45, 0, Math.PI * 2, true);
  wallShape.holes.push(hole);

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: 0.56, bevelEnabled: false, curveSegments: 24 });
  wallGeo.translate(0, 0, -0.28);
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.castShadow = true; wallMesh.receiveShadow = true;
  wallMesh.userData.skipCollider = true;
  g.add(wallMesh);

  // Carved chiseled blue-stone circular frame trim & stone plinth bases on left/right jambs
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.13, 10, 28), stoneMat);
  frame.position.set(0, 1.55, 0); frame.castShadow = true; frame.userData.skipCollider = true;
  g.add(frame);

  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.88, 0.68), stoneMat);
    plinth.position.set(side * 2.16, 0.44, 0); plinth.castShadow = true; plinth.receiveShadow = true;
    plinth.userData.solidProp = '古寺月洞门墙垛';
    g.add(plinth);
  }
  const coping = tiledRoof(6.2, 1.25, 0.34);
  coping.position.set(0, 4.38, 0); coping.userData.isRoofEave = true;
  g.add(coping);
  g.rotation.y = Math.PI / 2;
  return g;
}

export function buildTempleZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx, { redRep: [4, 2], roofRep: [6, 2] });
  const fl = createFlagstoneTextures(ctx.maxAnisotropy);
  for (const t of [fl.map, fl.bumpMap, fl.roughnessMap, fl.normalMap]) t?.repeat.set(26, 13);
  const yardMat = new THREE.MeshStandardMaterial({
    map: fl.map, normalMap: fl.normalMap, normalScale: new THREE.Vector2(0.85, 0.85),
    bumpMap: fl.bumpMap, bumpScale: 0.05, roughnessMap: fl.roughnessMap, roughness: 0.88, metalness: 0.04,
  });
  k.wetMaterials.push(yardMat);

  const lower = k.add(new THREE.Mesh(new THREE.PlaneGeometry(60, 24), yardMat), 0, 0, 5.5);
  lower.rotation.x = -Math.PI / 2; lower.receiveShadow = true; lower.userData.zoneGround = true;
  const upperDeck = k.box(50, 0.85, 17, yardMat, 0, 0.425, -8.5, k.group, false, true);
  upperDeck.userData.skipCollider = true;
  for (let i = 0; i < 5; i++) {
    const sy = ((i + 1) / 5) * 0.85;
    const st = k.box(29, sy, 0.5, k.mats.stonePlinth, 0, sy / 2, 1.45 - i * 0.44, k.group, true, true);
    st.userData.skipCollider = true;
  }
  const getGroundHeight = (_x: number, z: number) => (z <= 0 ? 0.85 : 0.17 * Math.max(0, Math.min(5, Math.floor((1.7 - z) / 0.44) + 1)));

  // Weathered cinnabar palace walls with 0.9m mossy stone plinth bases & dark AO contact strips
  const aoMat = new THREE.MeshBasicMaterial({ map: getGroundAoTexture(), transparent: true, opacity: 0.65, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const wx of [-13.8, 14.2]) {
    k.box(13.2, 0.92, 1.1, k.mats.stonePlinth, wx, 1.31, -6.8, k.group, true, true);
    k.box(13.0, 5.2, 0.9, k.mats.templeRedWall, wx, 4.35, -6.8, k.group, true, true);
    const wRoof = k.add(tiledRoof(13.6, 1.5, 0.36), wx, 6.95, -6.8); wRoof.userData.isRoofEave = true;
  }

  // Majestic 14.2m Tall Grand Mahavira Hall (大雄宝殿正殿 — double upturned eaves & granite Sumeru plinth)
  const hall = k.add(new THREE.Group(), 0, 0.85, -7.2);
  hall.userData.solidBuilding = '大雄宝殿正殿';
  const hallAo = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 8.8), aoMat);
  hallAo.rotation.x = -Math.PI / 2; hallAo.position.set(0, 0.02, 0.6); hallAo.userData.skipCollider = true; hall.add(hallAo);
  k.box(14.6, 0.95, 5.6, k.mats.stonePlinth, 0, 0.475, 0.3, hall, true, true);
  k.box(13.4, 7.2, 4.4, k.mats.templeRedWall, 0, 4.5, 0, hall, true, true);
  k.box(4.2, 4.5, 0.4, new THREE.MeshStandardMaterial({ color: 0x1a0607, emissive: 0x5c1111, emissiveIntensity: 0.42 }), 0, 3.15, 1.96, hall);

  const leftDoor = k.add(new THREE.Group(), -2.05, 0.9, 2.16, hall);
  k.box(2.02, 4.45, 0.24, k.mats.lacquerRedWood, 1.01, 2.22, 0, leftDoor);
  const rightDoor = k.add(new THREE.Group(), 2.05, 0.9, 2.16, hall);
  k.box(2.02, 4.45, 0.24, k.mats.lacquerRedWood, -1.01, 2.22, 0, rightDoor);

  const ashMat = new THREE.MeshBasicMaterial({ color: 0x62666b, transparent: true, opacity: 0, depthWrite: false });
  k.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.5), ashMat), 0, 3.15, 2.34, hall);
  const bloodMat = new THREE.MeshBasicMaterial({ color: 0x8f1215, transparent: true, opacity: 0, depthWrite: false });
  k.add(new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.3), bloodMat), 0, 3.1, 2.36, hall);

  for (const cx of [-5.4, -3.1, 3.1, 5.4]) {
    k.cyl(0.32, 0.38, 0.42, 10, k.mats.stonePlinth, cx, 1.12, 2.55, hall);
    k.cyl(0.24, 0.28, 6.7, 10, k.mats.lacquerRedWood, cx, 4.65, 2.55, hall, true);
  }
  const lowRoof = k.add(tiledRoof(16.6, 6.8, 1.55), 0, 8.0, 0.55, hall); lowRoof.userData.isRoofEave = true;
  const upperWall = k.box(9.6, 2.8, 3.4, k.mats.templeRedWall, 0, 9.7, 0, hall, true, true); upperWall.userData.isRoofEave = true;
  const topRoof = k.add(tiledRoof(13.2, 5.6, 1.65), 0, 11.1, 0.3, hall); topRoof.userData.isRoofEave = true;
  k.addPlaque('大雄宝殿', '密宗古刹 · 极乐法门', 'crimsonTemple', 4.0, 1.35, 0.18, 0, 6.65, 2.74, hall);
  [-3.8, 3.8].forEach((lx, i) => k.addLantern('templeGold', true, i * 1.9, lx, 6.85, 3.1, hall, 1.2));
  ctx.assetLoader.trySwapSlotWithGlb('temple_grand_hall', k.group, hall);
  k.addSpiritTalismans('三印血封', [[-1.1, 3.4, -4.72, -0.12], [0, 3.4, -4.72, 0], [1.1, 3.4, -4.72, 0.12]], 0.72, 1.58);

  // Left 5-tier ancient stone pagoda silhouette
  const pagoda = k.add(new THREE.Group(), -11.5, 0.85, -17.0);
  pagoda.userData.solidBuilding = '古刹浮屠塔';
  for (let t = 0; t < 5; t++) {
    const w = 4.0 - t * 0.48, y = t * 2.65;
    k.cyl(w * 0.45, w * 0.5, 2.2, 8, k.mats.greyBrick, 0, y + 1.1, 0, pagoda, true);
    k.add(new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 0.86, 8), k.mats.roofTile), 0, y + 2.45, 0, pagoda);
  }
  k.cyl(0.06, 0.15, 2.6, 6, k.mats.bronzeMetal, 0, 14.4, 0, pagoda);

  // Central Aged Verdigris Patina Bronze Censer on Carved Blue-Stone Sumeru Pedestal
  const patinaMat = new THREE.MeshStandardMaterial({ color: 0x45584b, roughness: 0.62, metalness: 0.54 });
  const agedRimMat = new THREE.MeshStandardMaterial({ color: 0x6b5a3c, roughness: 0.52, metalness: 0.62 });
  const censer = k.add(new THREE.Group(), 0, 0.85, -1.2);
  censer.userData.solidProp = '青铜古香炉';
  const cAo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), aoMat);
  cAo.rotation.x = -Math.PI / 2; cAo.position.y = 0.02; cAo.userData.skipCollider = true; censer.add(cAo);
  k.cyl(1.36, 1.52, 0.36, 8, k.mats.stonePlinth, 0, 0.18, 0, censer, true);
  k.cyl(1.12, 1.24, 0.32, 8, k.mats.stonePlinth, 0, 0.52, 0, censer, true);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    k.cyl(0.11, 0.15, 0.78, 8, patinaMat, Math.cos(a) * 0.56, 1.02, Math.sin(a) * 0.56, censer, true);
  }
  k.cyl(0.88, 0.70, 0.94, 14, patinaMat, 0, 1.66, 0, censer, true);
  const rim = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 8, 18), agedRimMat), 0, 2.12, 0, censer);
  rim.rotation.x = Math.PI / 2;
  for (const ex of [-0.98, 0.98]) k.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), agedRimMat), ex, 1.98, 0, censer);
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x3a2a24, emissive: 0xd94b22, emissiveIntensity: 0.75, roughness: 0.95 });
  k.cyl(0.76, 0.76, 0.12, 12, emberMat, 0, 2.06, 0, censer);

  const smokeTex = createPixelSmokeTexture();
  const smokePuffs = Array.from({ length: 22 }, (_, s) => {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, color: 0x99aeb5, transparent: true, opacity: 0.45, depthWrite: false });
    return { sprite: k.add(new THREE.Sprite(mat), 0, 2.22, 0, censer), mat, phase: s / 22, drift: ((s % 5) - 2) * 0.14 };
  });

  // Embedded Solid Courtyard Wall Circular Moon Gate (replaces floating red ring!) + Rear Ancient Well
  const moonWall = buildEmbeddedMoonGateWall(k.mats.templeRedWall, k.mats.stonePlinth, k.mats.roofTile);
  k.add(moonWall, 5.4, 0.85, -2.5);

  const well = k.add(new THREE.Group(), 8.8, 0.85, -2.4);
  well.userData.solidProp = '古刹幽井';
  k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.92, 12, 1, true), k.mats.stonePlinth), 0, 0.46, 0, well);
  const wellLip = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 16), k.mats.stonePlinth), 0, 0.92, 0, well); wellLip.rotation.x = Math.PI / 2;
  const abyss = k.add(new THREE.Mesh(new THREE.CircleGeometry(0.85, 12), new THREE.MeshBasicMaterial({ color: 0x09070a })), 0, 0.75, 0, well); abyss.rotation.x = -Math.PI / 2;
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x4b5b63, transparent: true, opacity: 0.45, depthWrite: false });
  const wellMist = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.6, 10, 1, true), mistMat), 0, 1.45, 0, well);

  const teaPlaque = k.addPlaque('旧义茶亭', '民国廿二年 · 施茶不取分文', 'chalkboard', 1.38, 0.65, 0.1, -7.8, 0.72, 2.0);
  teaPlaque.rotation.set(-0.22, 0, 0.14);

  k.addTrees([['cypress', -10.8, 0, 1.2, 1.25], ['cypress', 11.2, 0, 1.4, 1.25], ['cypress', -10.2, 0.85, -4.4, 1.35], ['cypress', 12.2, 0.85, -4.2, 1.3]]);
  k.addForegroundPillars([-10.5, 10.5], 5.8, 6.2);
  k.addMarker(-7.8, 1.8, 2.0, 0xe0bd78); k.addMarker(0, 3.55, -1.2, 0xd6894b);
  k.addMarker(8.8, 3.05, -2.4, 0x88b4c9); k.addMarker(0, 4.45, -4.5, 0xc93b33);

  return {
    group: k.group, bounds: { minX: -12.8, maxX: 12.8, minZ: -4.2, maxZ: 4.5 }, getGroundHeight,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    update: (elapsed, delta, isSpirit, _isRain, templeStage) => {
      emberMat.emissiveIntensity = (isSpirit ? 1.55 : 0.72) + Math.sin(elapsed * 3.1) * 0.22;
      wellMist.rotation.y = elapsed * 0.55; mistMat.color.setHex(isSpirit ? 0x6e1a20 : 0x4b5b63);
      for (const p of smokePuffs) {
        const life = (elapsed * 0.24 + p.phase) % 1, sc = 0.26 + life * 0.85;
        p.sprite.position.set(Math.sin(elapsed * 1.3 + p.phase * 9) * (0.14 + life * 0.42) + p.drift * life, 2.22 + life * 3.6, Math.cos(elapsed * 1.1 + p.phase * 7) * (0.1 + life * 0.25));
        p.sprite.scale.set(sc, sc, 1); p.mat.color.setHex(isSpirit ? 0xc4252d : 0x99aeb5);
        p.mat.opacity = Math.min(1, life * 4) * (1 - life) * (isSpirit ? 0.62 : 0.44);
      }
      ashMat.opacity = templeStage >= 1 ? 0.35 : 0; bloodMat.opacity = templeStage >= 2 ? 0.45 + Math.sin(elapsed * 2.2) * 0.1 : 0;
      const open = templeStage >= 2 ? 0.95 : 0;
      leftDoor.rotation.y = THREE.MathUtils.damp(leftDoor.rotation.y, -open, 3.5, delta);
      rightDoor.rotation.y = THREE.MathUtils.damp(rightDoor.rotation.y, open, 3.5, delta);
      k.animateMarkers(elapsed, 1.3);
    },
    dispose: () => disposeZoneGroup(k.group, [...smokePuffs.map((p) => p.mat), patinaMat, agedRimMat, aoMat]),
  };
}
