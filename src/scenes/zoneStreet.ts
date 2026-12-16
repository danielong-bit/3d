import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig, NpcBillboardRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createLatticeWindowTexture,
  createRoofTileTexture,
  createSignboardTexture,
  createTalismanDecalTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import { createTownsfolkNpcSprites } from '../engine/pixelSprites';
import {
  SharedArchMaterials,
  createForegroundPillar,
  createHotspotMarker,
  createJiangnanShopBuilding,
  createMeritStele,
  createStylizedTree,
  createVendingMachine,
} from './archBuilders';

/**
 * ① 主要大街 & 小巷
 * Central Jiangnan flagstone street featuring:
 * - 百草堂药铺 + Republic-era Road Merit Stele (past warmth)
 * - 赵记茶面摊 + Student Free-Noodle Chalkboard (past warmth)
 * - Recessed dark brick alleyway with Normal-Mapped Wall & hidden Spirit Vision talismans (Act 1 Paper Bride puzzle)
 * - Uncanny red vending machine
 * - Locked back-alley wooden door to ⑥ 纸扎铺 (Act-Gate test!)
 * - Foreground wooden arcade pillars for real 2.5D depth parallax occlusion
 */
export function buildStreetZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const npcBillboards: NpcBillboardRig[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared PBR materials
  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  greyBrickTex.map.repeat.set(2.5, 2.2);
  greyBrickTex.bumpMap?.repeat.set(2.5, 2.2);

  const plasterTex = createBrickWallTextures(ctx.maxAnisotropy, 'plaster');
  plasterTex.map.repeat.set(2, 2);
  plasterTex.bumpMap?.repeat.set(2, 2);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(16, 5);
  flagstoneTex.bumpMap?.repeat.set(16, 5);
  flagstoneTex.roughnessMap?.repeat.set(16, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(4, 2);
  roofTex.bumpMap?.repeat.set(4, 2);

  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');
  const warmWinTex = createLatticeWindowTexture(ctx.maxAnisotropy, true);
  const dimWinTex = createLatticeWindowTexture(ctx.maxAnisotropy, false);

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({
      map: greyBrickTex.map,
      bumpMap: greyBrickTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.04,
    }),
    plasterWall: new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.05,
      roughness: 0.9,
      metalness: 0.02,
    }),
    templeRedWall: new THREE.MeshStandardMaterial({
      color: 0x6b241d,
      roughness: 0.85,
    }),
    stonePlinth: new THREE.MeshStandardMaterial({
      color: 0x4b4f56,
      roughness: 0.85,
      metalness: 0.08,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.72,
      metalness: 0.08,
    }),
    lacquerRedWood: new THREE.MeshStandardMaterial({
      map: redWoodTex,
      roughness: 0.55,
      metalness: 0.12,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.62,
      metalness: 0.15,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      map: warmWinTex,
      emissive: new THREE.Color(0xdca04c),
      emissiveMap: warmWinTex,
      emissiveIntensity: 0.65,
      roughness: 0.55,
    }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: dimWinTex,
      emissive: new THREE.Color(0x52646c),
      emissiveMap: dimWinTex,
      emissiveIntensity: 0.25,
      roughness: 0.65,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({
      color: 0x9b7942,
      roughness: 0.35,
      metalness: 0.82,
    }),
  };

  // Ground: Bluestone flagstone street + distant stone terrain extending beyond playable lane
  const streetMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.08,
  });
  wetMaterials.push(streetMat);

  const streetGround = new THREE.Mesh(new THREE.PlaneGeometry(66, 22), streetMat);
  streetGround.rotation.x = -Math.PI / 2;
  streetGround.position.set(0, 0, 1.5);
  streetGround.receiveShadow = true;
  group.add(streetGround);

  // Raised curb step along shopfronts
  const curb = new THREE.Mesh(new THREE.BoxGeometry(46, 0.16, 2.2), mats.stonePlinth);
  curb.position.set(0, 0.08, -3.5);
  curb.receiveShadow = true;
  group.add(curb);

  // ====== Building 1 (West): 百草堂药铺 ======
  const baicaotang = createJiangnanShopBuilding(mats, {
    width: 6.4,
    height: 5.4,
    depth: 4.2,
    wallStyle: 'plaster',
    signTitle: '百草堂',
    signSubtitle: '古镇老字号 · 安神续香',
    signStyle: 'goldBlack',
    lanternStyle: 'warmRed',
    warmWindows: true,
    withLight: true,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 0.3,
  });
  baicaotang.position.set(-7.6, 0, -6.2);
  group.add(baicaotang);
  ctx.assetLoader.trySwapSlotWithGlb('street_baicaotang', group, baicaotang);

  // Past warmth prop 1: 民国廿四年修路功德残碑 (next to Baicaotang)
  const stele = createMeritStele(mats);
  stele.position.set(-9.8, 0, -2.9);
  group.add(stele);
  const steleMarker = createHotspotMarker(0xe0bd78);
  steleMarker.position.set(-9.8, 2.25, -2.9);
  group.add(steleMarker);

  // ====== Building 2 (Center-West): 赵记茶面摊 ======
  const noodleShop = createJiangnanShopBuilding(mats, {
    width: 5.4,
    height: 4.9,
    depth: 4.0,
    wallStyle: 'greyBrick',
    signTitle: '赵记茶面',
    signSubtitle: '阳春面 · 笋干热茶',
    signStyle: 'goldBlack',
    lanternStyle: 'warmRed',
    warmWindows: true,
    withLight: false,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 1.7,
  });
  noodleShop.position.set(-1.3, 0, -6.1);
  group.add(noodleShop);
  ctx.assetLoader.trySwapSlotWithGlb('street_noodle_shop', group, noodleShop);

  // Wooden noodle stall canopy & old chalk blackboard (过去烟火物件 2)
  const stallGroup = new THREE.Group();
  stallGroup.position.set(-2.2, 0, -3.2);
  const stallCounter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 0.82), mats.darkWood);
  stallCounter.position.y = 0.46;
  stallCounter.castShadow = true;
  stallGroup.add(stallCounter);

  const chalkTex = createSignboardTexture(
    '学堂娃赊面免钱',
    '民国廿三年秋 · 赵守仁',
    'chalkboard',
    ctx.maxAnisotropy
  );
  const chalkMat = new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.9 });
  const chalkBoard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.08), chalkMat);
  chalkBoard.position.set(0, 1.38, 0.36);
  chalkBoard.rotation.x = -0.14;
  chalkBoard.castShadow = true;
  stallGroup.add(chalkBoard);
  group.add(stallGroup);

  const chalkMarker = createHotspotMarker(0xe0bd78);
  chalkMarker.position.set(-2.2, 2.25, -2.9);
  group.add(chalkMarker);

  // ====== Recessed Alleyway (Center-East, x ≈ 3.1): 法线暗墙小巷 ======
  // Deep narrow gap between 赵记茶面 and eastern brick wall, lit dramatically by oil lamp
  const alleyBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.4, 0.5), mats.greyBrick);
  alleyBackWall.position.set(3.1, 2.7, -5.8);
  alleyBackWall.receiveShadow = true;
  group.add(alleyBackWall);

  // Recessed stone niche on the alley wall where the ledger page is hidden
  const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.65, 0.36), mats.stonePlinth);
  nicheFrame.position.set(3.1, 1.55, -5.45);
  group.add(nicheFrame);

  const nicheRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.3, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.95 })
  );
  nicheRecess.position.set(3.1, 1.55, -5.32);
  group.add(nicheRecess);

  // Alley overhead bridge arch
  const alleyArch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.6), mats.greyBrick);
  alleyArch.position.set(3.1, 4.65, -4.4);
  alleyArch.castShadow = true;
  group.add(alleyArch);

  // Spirit-vision hidden crimson talismans & blood-seal glyphs plastered across the alley wall
  const talTex1 = createTalismanDecalTexture('镇煞封印');
  const talTex2 = createTalismanDecalTexture('幽冥名册');
  [
    { x: 2.55, y: 2.1, z: -5.24, rot: 0.08, tex: talTex1 },
    { x: 3.65, y: 1.95, z: -5.24, rot: -0.1, tex: talTex2 },
    { x: 3.1, y: 2.85, z: -5.24, rot: 0.02, tex: talTex1 },
  ].forEach((t) => {
    const mat = new THREE.MeshBasicMaterial({
      map: t.tex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.95), mat);
    m.position.set(t.x, t.y, t.z);
    m.rotation.z = t.rot;
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  const alleyMarker = createHotspotMarker(0xcf563f);
  alleyMarker.position.set(3.1, 2.5, -3.4);
  group.add(alleyMarker);

  // ====== Uncanny Red Vending Machine (x = 6.7) ======
  const vending = createVendingMachine(ctx.maxAnisotropy, spiritOnlyObjects);
  vending.position.set(6.7, 0.16, -3.6);
  group.add(vending);

  // ====== Building 3 (East): 往生纸扎铺·后巷暗门 (Act-Gate Locked Door!) ======
  const eastShop = createJiangnanShopBuilding(mats, {
    width: 6.2,
    height: 5.5,
    depth: 4.2,
    wallStyle: 'greyBrick',
    signTitle: '往生纸扎',
    signSubtitle: '后巷偏门 · 闲人免进',
    signStyle: 'whiteFuneral',
    lanternStyle: 'paleWhite',
    warmWindows: false,
    withLight: true,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 2.9,
  });
  eastShop.position.set(10.6, 0, -6.2);
  group.add(eastShop);
  ctx.assetLoader.trySwapSlotWithGlb('street_paper_shop_back', group, eastShop);

  // Spirit-only blood seal cross over the locked door
  const doorSealMat = new THREE.MeshBasicMaterial({
    map: talTex1,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const doorSeal = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.15), doorSealMat);
  doorSeal.position.set(10.6, 1.85, -3.95);
  doorSeal.visible = false;
  group.add(doorSeal);
  spiritOnlyObjects.push(doorSeal);

  const gateMarker = createHotspotMarker(0x9fb8c9);
  gateMarker.position.set(10.6, 2.75, -3.4);
  group.add(gateMarker);

  // ====== Flanking Distant Buildings & Archway Silhouettes (Horizon Depth, no empty box) ======
  const farWestHouse = createJiangnanShopBuilding(mats, {
    width: 5.8,
    height: 5.0,
    depth: 4.0,
    wallStyle: 'greyBrick',
    warmWindows: true,
    recessedDoor: false,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 4.1,
  });
  farWestHouse.position.set(-14.6, 0, -6.4);
  group.add(farWestHouse);

  const farEastHouse = createJiangnanShopBuilding(mats, {
    width: 5.8,
    height: 5.2,
    depth: 4.0,
    wallStyle: 'plaster',
    warmWindows: false,
    recessedDoor: false,
    lanternStyle: 'paleWhite',
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 5.3,
  });
  farEastHouse.position.set(17.2, 0, -6.5);
  group.add(farEastHouse);

  // Background tree silhouettes peeking over eaves
  const tree1 = createStylizedTree('cypress', mats);
  tree1.position.set(-12.2, 0, -9.8);
  group.add(tree1);
  const tree2 = createStylizedTree('willow', mats);
  tree2.position.set(14.8, 0, -9.5);
  group.add(tree2);

  // ====== Foreground Timber Pillars (前景木柱遮挡层 for true 2.5D parallax) ======
  [-11.0, -3.6, 5.2, 13.4].forEach((pxPos) => {
    const fgPillar = createForegroundPillar(mats, 5.4);
    fgPillar.position.set(pxPos, 0, 5.15);
    group.add(fgPillar);
  });

  // Foreground overhead eave lintel connecting the foreground arcade pillars
  const fgBeam = new THREE.Mesh(new THREE.BoxGeometry(34, 0.32, 0.38), mats.darkWood);
  fgBeam.position.set(1.2, 5.5, 5.15);
  group.add(fgBeam);

  // ====== Dual-State Townsfolk NPC: 百草堂药铺伙计 ======
  const herbalistPair = createTownsfolkNpcSprites('herbalist');
  disposables.push(herbalistPair);

  const npcMat = new THREE.SpriteMaterial({
    map: herbalistPair.surface,
    transparent: true,
    alphaTest: 0.1,
  });
  const npcSprite = new THREE.Sprite(npcMat);
  npcSprite.scale.set(1.25, 1.88, 1);
  npcSprite.position.set(-6.8, 0.94, -1.7);
  group.add(npcSprite);

  // Contact shadow under NPC
  const npcShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.55),
    new THREE.MeshBasicMaterial({
      map: ctx.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  npcShadow.rotation.x = -Math.PI / 2;
  npcShadow.position.set(-6.8, 0.02, -1.7);
  group.add(npcShadow);

  npcBillboards.push({
    sprite: npcSprite,
    surfaceTex: herbalistPair.surface,
    spiritTex: herbalistPair.spirit,
  });

  // Gently animate hotspot markers
  const markers = [steleMarker, chalkMarker, alleyMarker, gateMarker];

  return {
    group,
    bounds: { minX: -12.6, maxX: 13.0, minZ: -2.55, maxZ: 3.3 },
    getGroundHeight: (_x: number, z: number) => (z < -2.35 ? 0.14 : 0),
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards,
    update: (elapsed: number) => {
      markers.forEach((m, i) => {
        m.rotation.y = elapsed * 1.4 + i;
        m.position.y = (i === 3 ? 2.75 : i === 2 ? 2.5 : 2.25) + Math.sin(elapsed * 2.2 + i) * 0.08;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    },
  };
}
