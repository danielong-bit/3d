import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createLatticeWindowTexture,
  createRoofTileTexture,
  createSignboardTexture,
  createTalismanDecalTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import {
  SharedArchMaterials,
  createForegroundPillar,
  createHotspotMarker,
  createStylizedTree,
} from './archBuilders';

/**
 * ③ 古镇学校（西）
 * - Brick-walled Republic school playground
 * - Rusted flagpole with weathered pennant
 * - 2-story Republic brick-and-timber schoolhouse facade
 * - Flickering green emergency light above dark corridor entrance
 * - Locked rusted iron perimeter gate on the west end leading to ④ 神秘老宅
 */
export function buildSchoolZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  greyBrickTex.map.repeat.set(4, 2.2);
  greyBrickTex.bumpMap?.repeat.set(4, 2.2);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(14, 6);
  flagstoneTex.bumpMap?.repeat.set(14, 6);
  flagstoneTex.roughnessMap?.repeat.set(14, 6);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(6, 2);

  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');
  const dimWinTex = createLatticeWindowTexture(ctx.maxAnisotropy, false);

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({
      map: greyBrickTex.map,
      bumpMap: greyBrickTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
    }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0xbcb5a6, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x733029, roughness: 0.86 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.86 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.56 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.62, metalness: 0.14 }),
    warmWindow: new THREE.MeshStandardMaterial({ map: dimWinTex, roughness: 0.6 }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: dimWinTex,
      emissive: new THREE.Color(0x3b634f),
      emissiveMap: dimWinTex,
      emissiveIntensity: 0.32,
      roughness: 0.62,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x7a6544, roughness: 0.45, metalness: 0.75 }),
  };

  const playgroundMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.05,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.85,
    metalness: 0.06,
  });
  wetMaterials.push(playgroundMat);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 24), playgroundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 1.5);
  ground.receiveShadow = true;
  group.add(ground);

  // ====== Republic Brick-and-Timber 2-Story Schoolhouse (民国砖木教学楼) ======
  const schoolBuilding = new THREE.Group();
  schoolBuilding.position.set(1.5, 0, -6.2);

  const mainFacade = new THREE.Mesh(new THREE.BoxGeometry(14.6, 6.4, 4.6), mats.greyBrick);
  mainFacade.position.y = 3.2;
  mainFacade.castShadow = true;
  mainFacade.receiveShadow = true;
  schoolBuilding.add(mainFacade);

  // Horizontal white plaster cornice separating stories
  const midTrim = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.28, 4.85), mats.plasterWall);
  midTrim.position.y = 3.35;
  schoolBuilding.add(midTrim);

  // Pitched Republic roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.36, 5.8), mats.roofTile);
  roof.position.set(0, 6.65, 0.2);
  roof.rotation.x = 0.2;
  roof.castShadow = true;
  schoolBuilding.add(roof);

  // Recessed central corridor archway
  const corridorRecess = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.0, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x0f1513, roughness: 0.95 })
  );
  corridorRecess.position.set(0, 1.5, 2.08);
  schoolBuilding.add(corridorRecess);

  const corridorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 0.55), mats.darkWood);
  corridorFrame.position.set(0, 3.06, 2.25);
  schoolBuilding.add(corridorFrame);

  // Two rows of classroom windows
  [-5.2, -2.8, 2.8, 5.2].forEach((wx) => {
    [1.7, 4.8].forEach((wy) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.52, 0.16), mats.darkWood);
      frame.position.set(wx, wy, 2.32);
      schoolBuilding.add(frame);

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.34), mats.dimWindow);
      pane.position.set(wx, wy, 2.41);
      schoolBuilding.add(pane);
    });
  });

  // School plaque: 灵佛小学
  const plaqueTex = createSignboardTexture('灵佛小学', '民国十八年立校', 'goldBlack', ctx.maxAnisotropy);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.95, 0.14),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 })
  );
  plaque.position.set(0, 4.45, 2.44);
  schoolBuilding.add(plaque);

  // Flickering Green Emergency Light above corridor entrance (闪烁应急绿灯)
  const emergencyMat = new THREE.MeshStandardMaterial({
    color: 0x3be87a,
    emissive: new THREE.Color(0x28d66b),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const emergencyBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.18), emergencyMat);
  emergencyBox.position.set(0, 3.28, 2.45);
  schoolBuilding.add(emergencyBox);

  const emergencyLight = new THREE.PointLight(0x32e074, 2.8, 9.0, 1.7);
  emergencyLight.position.set(0, 3.05, 2.8);
  schoolBuilding.add(emergencyLight);

  group.add(schoolBuilding);
  ctx.assetLoader.trySwapSlotWithGlb('school_main_building', group, schoolBuilding);

  // ====== Rusted Playground Flagpole (锈蚀旗杆) ======
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c2b,
    roughness: 0.82,
    metalness: 0.55,
  });
  const flagBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.52, 8), mats.stonePlinth);
  flagBase.position.set(-4.4, 0.26, -1.6);
  group.add(flagBase);

  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 7.2, 8), rustMat);
  flagpole.position.set(-4.4, 3.85, -1.6);
  flagpole.castShadow = true;
  group.add(flagpole);

  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.62),
    new THREE.MeshStandardMaterial({
      color: 0x6f2d28,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  pennant.position.set(-3.82, 6.85, -1.6);
  group.add(pennant);

  // ====== Western Perimeter Wall & Locked Rusted Iron Gate (封锁铁门) ======
  const ironGateGroup = new THREE.Group();
  ironGateGroup.position.set(-11.0, 0, 0.4);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2f2926,
    roughness: 0.75,
    metalness: 0.72,
  });

  // Flanking brick gate piers
  [-1.7, 1.7].forEach((gz) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 3.2, 0.68), mats.greyBrick);
    pier.position.set(0, 1.6, gz);
    pier.castShadow = true;
    ironGateGroup.add(pier);
  });

  // Iron bars spanning the gate
  for (let i = -6; i <= 6; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 6), ironMat);
    bar.position.set(0, 1.45, i * 0.22);
    ironGateGroup.add(bar);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 3.0), ironMat);
  topRail.position.set(0, 2.75, 0);
  ironGateGroup.add(topRail);

  const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), mats.bronzeMetal);
  padlock.position.set(0.14, 1.45, 0);
  ironGateGroup.add(padlock);

  group.add(ironGateGroup);

  // Spirit Vision blood seal on the locked iron gate
  const talTex = createTalismanDecalTexture('禁步老宅');
  const gateTal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.95),
    new THREE.MeshBasicMaterial({ map: talTex, transparent: true, side: THREE.DoubleSide })
  );
  gateTal.rotation.y = Math.PI / 2;
  gateTal.position.set(-10.75, 1.9, 0.4);
  gateTal.visible = false;
  group.add(gateTal);
  spiritOnlyObjects.push(gateTal);

  // Trees & foreground brick schoolyard pillars
  const t1 = createStylizedTree('cypress', mats);
  t1.position.set(-8.6, 0, -5.8);
  group.add(t1);
  const t2 = createStylizedTree('willow', mats);
  t2.position.set(9.8, 0, -5.4);
  group.add(t2);

  [-6.8, 7.6].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.2);
    p.position.set(fx, 0, 5.3);
    group.add(p);
  });

  const gateMarker = createHotspotMarker(0xcf563f);
  gateMarker.position.set(-10.2, 2.75, 0.4);
  group.add(gateMarker);

  const doorMarker = createHotspotMarker(0x52c780);
  doorMarker.position.set(1.5, 2.8, -2.6);
  group.add(doorMarker);

  return {
    group,
    bounds: { minX: -11.4, maxX: 11.6, minZ: -2.3, maxZ: 3.4 },
    getGroundHeight: () => 0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number, _delta: number, isSpirit: boolean) => {
      // Unsettling flickering green emergency light
      const flick = Math.sin(elapsed * 19) * Math.sin(elapsed * 7.3) > 0.45 ? 0.25 : 2.9;
      emergencyLight.intensity = isSpirit ? flick * 1.4 : flick;
      emergencyMat.emissiveIntensity = flick > 1 ? 1.8 : 0.3;
      pennant.rotation.y = Math.sin(elapsed * 2.5) * 0.22;

      gateMarker.rotation.y = elapsed * 1.4;
      gateMarker.position.y = 2.75 + Math.sin(elapsed * 2.2) * 0.08;
      doorMarker.rotation.y = elapsed * 1.2 + 1;
      doorMarker.position.y = 2.8 + Math.sin(elapsed * 2.1 + 1) * 0.08;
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
