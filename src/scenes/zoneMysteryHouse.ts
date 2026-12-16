import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createLatticeWindowTexture,
  createRoofTileTexture,
  createTalismanDecalTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import {
  SharedArchMaterials,
  createForegroundPillar,
  createHotspotMarker,
  createLantern,
  createStylizedTree,
} from './archBuilders';

/**
 * ④ 神秘老宅（西北 · 紧挨学校，和尚智净藏匿线索处）
 * - Abandoned 2-story Republic mansion draped in gnarled dry vines
 * - Weathered broken veranda pillars
 * - Deep dark vestibule entrance holding the Monk's Secret Study puzzle (Act 3)
 * - Floating Spirit Vision sutra runes protecting the house
 */
export function buildMysteryHouseZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  greyBrickTex.map.repeat.set(3, 2.4);
  greyBrickTex.bumpMap?.repeat.set(3, 2.4);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(14, 5);
  flagstoneTex.bumpMap?.repeat.set(14, 5);
  flagstoneTex.roughnessMap?.repeat.set(14, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(5, 2);

  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const dimWinTex = createLatticeWindowTexture(ctx.maxAnisotropy, false);

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({
      map: greyBrickTex.map,
      bumpMap: greyBrickTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.9,
    }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0x8b877d, roughness: 0.94 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x5c231e, roughness: 0.88 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.88 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.78 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ color: 0x451f1a, roughness: 0.72 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.68 }),
    warmWindow: new THREE.MeshStandardMaterial({ map: dimWinTex, roughness: 0.7 }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: dimWinTex,
      emissive: new THREE.Color(0x524838),
      emissiveIntensity: 0.18,
      roughness: 0.72,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x736143, roughness: 0.45, metalness: 0.75 }),
  };

  const yardMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.07,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.06,
  });
  wetMaterials.push(yardMat);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(52, 22), yardMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 1.5);
  ground.receiveShadow = true;
  group.add(ground);

  // ====== Abandoned 2-Story Republic Mansion (荒废民国二层旧宅) ======
  const mansion = new THREE.Group();
  mansion.position.set(-1.5, 0, -6.2);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.62, 5.8), mats.stonePlinth);
  plinth.position.set(0, 0.31, 0.6);
  plinth.receiveShadow = true;
  mansion.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(10.8, 6.8, 4.8), mats.greyBrick);
  body.position.set(0, 4.0, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  mansion.add(body);

  // Deep shadowy recessed foyer doorway (深暗门厅)
  const foyer = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.1, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x0b0909, roughness: 0.98 })
  );
  foyer.position.set(0, 2.15, 2.1);
  mansion.add(foyer);

  // Veranda balcony & broken columns (残破廊柱)
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.28, 1.8), mats.stonePlinth);
  balcony.position.set(0, 3.85, 2.95);
  balcony.castShadow = true;
  mansion.add(balcony);

  [-4.6, -2.0, 2.0, 4.6].forEach((cx, idx) => {
    // One column intentionally cracked/shortened for ruined feel
    const broken = idx === 3;
    const h = broken ? 2.1 : 3.25;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, h, 8), mats.darkWood);
    col.position.set(cx, 0.62 + h / 2, 3.5);
    if (broken) col.rotation.z = 0.08;
    col.castShadow = true;
    mansion.add(col);
  });

  // Upper windows & overhanging pitched roof
  [-3.4, 0, 3.4].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.45), mats.dimWindow);
    win.position.set(wx, 5.4, 2.42);
    mansion.add(win);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.36, 6.4), mats.roofTile);
  roof.position.set(0, 7.65, 0.3);
  roof.rotation.x = 0.22;
  roof.castShadow = true;
  mansion.add(roof);

  // ====== Gnarled Dry Vines creeping across the mansion facade (枯藤缠绕) ======
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b2e22, roughness: 0.96 });
  for (let v = 0; v < 9; v++) {
    const pts: THREE.Vector3[] = [];
    const startX = -4.8 + v * 1.15;
    for (let s = 0; s < 6; s++) {
      pts.push(
        new THREE.Vector3(
          startX + Math.sin(s * 1.3 + v) * 0.45,
          0.6 + s * 1.25,
          2.55 + Math.cos(s + v) * 0.14
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.065, 5, false), vineMat);
    mansion.add(tube);
  }

  // Single dim amber lantern inside porch
  const porchLantern = createLantern('templeGold', true, 1.2);
  porchLantern.group.position.set(-1.3, 3.65, 3.2);
  mansion.add(porchLantern.group);
  lanterns.push(porchLantern.rig);

  group.add(mansion);
  ctx.assetLoader.trySwapSlotWithGlb('mystery_house_main', group, mansion);

  // Spirit Vision protective Buddhist sutras glowing across veranda
  const talTex = createTalismanDecalTexture('极乐在心');
  [-3.2, 0, 3.2].forEach((sx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 1.12),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true })
    );
    m.position.set(-1.5 + sx, 2.75, -2.55);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // Overgrown cypress & dead branches
  [
    [-9.0, 0, -4.6],
    [6.6, 0, -5.0],
    [9.2, 0, -3.8],
  ].forEach(([tx, ty, tz]) => {
    const t = createStylizedTree('cypress', mats);
    t.position.set(tx, ty, tz);
    group.add(t);
  });

  // Foreground decayed wooden pillars
  [-7.2, 6.8].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.1);
    p.position.set(fx, 0, 5.2);
    group.add(p);
  });

  const studyMarker = createHotspotMarker(0xe5a25c);
  studyMarker.position.set(-1.5, 2.85, -2.4);
  group.add(studyMarker);

  const vineMarker = createHotspotMarker(0x9fb8c9);
  vineMarker.position.set(4.2, 2.2, -1.8);
  group.add(vineMarker);

  return {
    group,
    bounds: { minX: -9.8, maxX: 10.6, minZ: -2.2, maxZ: 3.3 },
    getGroundHeight: () => 0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number) => {
      studyMarker.rotation.y = elapsed * 1.4;
      studyMarker.position.y = 2.85 + Math.sin(elapsed * 2.2) * 0.08;
      vineMarker.rotation.y = elapsed * 1.2 + 1;
      vineMarker.position.y = 2.2 + Math.sin(elapsed * 2.1 + 1) * 0.08;
    },
    dispose: () => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    },
  };
}
