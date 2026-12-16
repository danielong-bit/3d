import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig, NpcBillboardRig } from './types';
import {
  createBrickWallTextures,
  createCanalWaterTextures,
  createFlagstoneTextures,
  createLanternHaloTexture,
  createLatticeWindowTexture,
  createRainRippleTexture,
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
  createLantern,
  createStylizedTree,
} from './archBuilders';

function createPaperEffigyFigure(colorHex: number): THREE.Group {
  const fig = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.9 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xc93b34 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161414 });

  // Paper tunic body
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.08, 6), robeMat);
  body.position.y = 0.54;
  body.castShadow = true;
  fig.add(body);

  // Pale paper head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), faceMat);
  head.position.y = 1.24;
  fig.add(head);

  // Painted circular cheeks & fixed smile eyes
  [-0.08, 0.08].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), blushMat);
    cheek.position.set(cx, 1.21, 0.17);
    fig.add(cheek);

    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.018, 6), eyeMat);
    eye.position.set(cx * 0.75, 1.27, 0.172);
    fig.add(eye);
  });

  // Traditional paper cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.17, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x201e24, roughness: 0.9 })
  );
  cap.position.y = 1.42;
  fig.add(cap);

  return fig;
}

/**
 * ⑥ 纸扎铺（青雾水巷运河桥头）
 * - Rippling canal water & walkable 3D stone arch bridge
 * - 往生纸扎铺 facade flanked by eerie smiling paper effigies & pale white lanterns
 * - Past warmth night-lantern shelter wooden post
 */
export function buildPaperShopZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const npcBillboards: NpcBillboardRig[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  greyBrickTex.map.repeat.set(2.5, 2.2);
  greyBrickTex.bumpMap?.repeat.set(2.5, 2.2);

  const plasterTex = createBrickWallTextures(ctx.maxAnisotropy, 'plaster');
  plasterTex.map.repeat.set(2, 2);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(12, 4);
  flagstoneTex.bumpMap?.repeat.set(12, 4);
  flagstoneTex.roughnessMap?.repeat.set(12, 4);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(4, 2);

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
    }),
    plasterWall: new THREE.MeshStandardMaterial({ map: plasterTex.map, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x6b241d, roughness: 0.85 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.84 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.58 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.6, metalness: 0.16 }),
    warmWindow: new THREE.MeshStandardMaterial({
      map: warmWinTex,
      emissive: new THREE.Color(0xcfa062),
      emissiveMap: warmWinTex,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: dimWinTex,
      emissive: new THREE.Color(0x6b8491),
      emissiveMap: dimWinTex,
      emissiveIntensity: 0.42,
      roughness: 0.62,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x9b7942, roughness: 0.35, metalness: 0.8 }),
  };

  const embankmentMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    normalMap: flagstoneTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.05,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.75,
    metalness: 0.1,
  });
  wetMaterials.push(embankmentMat);

  // Canal Water with animated HD-2D pixel ripples
  const waterTex = createCanalWaterTextures(ctx.maxAnisotropy);
  waterTex.map.repeat.set(4, 14);
  waterTex.normalMap?.repeat.set(4, 14);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex.map,
    normalMap: waterTex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: 0x3b6370,
    emissive: new THREE.Color(0x0b1a20),
    roughness: 0.14,
    metalness: 0.55,
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 48, 24, 24), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.set(0, -1.05, -2);
  waterPlane.receiveShadow = true;
  group.add(waterPlane);

  // Floating glowing Lotus River Lanterns (飘浮微光荷花河灯)
  const lotusHaloTex = createLanternHaloTexture();
  disposables.push(lotusHaloTex);
  const lotusLanterns: { grp: THREE.Group; baseX: number; speed: number; phase: number; halo: THREE.SpriteMaterial }[] = [];
  const lotusConfigs = [
    { x: -1.6, z: -7.5, speed: 0.42, phase: 0.3 },
    { x: 0.9, z: -3.2, speed: 0.36, phase: 1.9 },
    { x: -0.7, z: 3.1, speed: 0.48, phase: 3.5 },
    { x: 1.7, z: -11.4, speed: 0.38, phase: 4.8 },
  ];
  lotusConfigs.forEach((cfg) => {
    const lGrp = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.03, 8),
      new THREE.MeshStandardMaterial({ color: 0x26442f, roughness: 0.8 })
    );
    lGrp.add(pad);
    const petals = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.14, 6),
      new THREE.MeshStandardMaterial({
        color: 0xf6c992,
        emissive: new THREE.Color(0xff9a44),
        emissiveIntensity: 1.35,
        roughness: 0.5,
      })
    );
    petals.rotation.x = Math.PI;
    petals.position.y = 0.09;
    lGrp.add(petals);
    const haloMat = new THREE.SpriteMaterial({
      map: lotusHaloTex,
      color: 0xffa652,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.95, 0.95, 1);
    halo.position.y = 0.18;
    lGrp.add(halo);
    lGrp.position.set(cfg.x, -1.01, cfg.z);
    group.add(lGrp);
    lotusLanterns.push({ grp: lGrp, baseX: cfg.x, speed: cfg.speed, phase: cfg.phase, halo: haloMat });
  });

  // Canal water rain-ripple rings
  const rippleTex = createRainRippleTexture();
  disposables.push(rippleTex);
  const waterRipples: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      map: rippleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(-2.4 + (i % 4) * 1.6, -1.02, -9.5 + Math.floor(i / 4) * 7.5);
    group.add(rMesh);
    waterRipples.push({ mesh: rMesh, mat: rMat, phase: i * 0.73 });
  }

  const westBank = new THREE.Mesh(new THREE.BoxGeometry(16, 1.35, 18), embankmentMat);
  westBank.position.set(-11.4, -0.68, 0.5);
  westBank.receiveShadow = true;
  group.add(westBank);

  const eastBank = new THREE.Mesh(new THREE.BoxGeometry(16, 1.35, 18), embankmentMat);
  eastBank.position.set(11.4, -0.68, 0.5);
  eastBank.receiveShadow = true;
  group.add(eastBank);

  // Stone Arch Bridge
  const bridgeHeightAt = (x: number): number => {
    const absX = Math.abs(x);
    if (absX >= 3.6) return 0;
    const t = Math.cos((absX / 3.6) * (Math.PI / 2));
    return t * t * 1.18;
  };

  const segCount = 12;
  const segW = 7.2 / segCount;
  for (let i = 0; i < segCount; i++) {
    const cx = -3.6 + (i + 0.5) * segW;
    const cy = bridgeHeightAt(cx);
    const nextY = bridgeHeightAt(cx + segW * 0.45);
    const prevY = bridgeHeightAt(cx - segW * 0.45);
    const slope = Math.atan2(nextY - prevY, segW * 0.9);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.08, 0.36, 3.8), mats.stonePlinth);
    slab.position.set(cx, cy - 0.18, 0.5);
    slab.rotation.z = slope;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    [-1.25, 2.25].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.06, 0.72, 0.22), mats.greyBrick);
      rail.position.set(cx, cy + 0.36, rz);
      rail.rotation.z = slope;
      rail.castShadow = true;
      group.add(rail);
    });
  }

  [-3.4, 3.4].forEach((bx, idx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.3, 0.32), mats.stonePlinth);
    post.position.set(bx, 1.15, -1.25);
    post.castShadow = true;
    group.add(post);

    const { group: lGroup, rig } = createLantern('paleWhite', true, idx * 2.1);
    lGroup.position.set(bx, 2.32, -0.95);
    group.add(lGroup);
    lanterns.push(rig);
  });

  // Past Warmth Post
  const signPost = new THREE.Group();
  signPost.position.set(-5.4, 0, -2.1);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), mats.darkWood);
  pole.position.y = 1.25;
  signPost.add(pole);

  const noteTex = createSignboardTexture('夜航护灯牌', '民国廿五年 · 桥头护灯会', 'chalkboard', ctx.maxAnisotropy);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.75, 0.08),
    new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.88 })
  );
  board.position.set(0, 1.65, 0.12);
  signPost.add(board);
  group.add(signPost);

  const signMarker = createHotspotMarker(0xe0bd78);
  signMarker.position.set(-5.4, 2.45, -1.9);
  group.add(signMarker);

  // 往生纸扎铺 + Smiling Paper Effigies flanking the entrance (门口陈列笑脸纸人与白灯笼)
  const paperShop = createJiangnanShopBuilding(mats, {
    width: 6.4,
    height: 5.5,
    depth: 4.4,
    wallStyle: 'greyBrick',
    signTitle: '往生纸扎',
    signSubtitle: '冥器扎作 · 孙记老铺',
    signStyle: 'whiteFuneral',
    lanternStyle: 'paleWhite',
    warmWindows: false,
    withLight: true,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 0.8,
  });
  paperShop.position.set(6.8, 0, -5.8);
  group.add(paperShop);
  ctx.assetLoader.trySwapSlotWithGlb('canal_paper_shop', group, paperShop);

  const effigyLeft = createPaperEffigyFigure(0x2e5b4e);
  effigyLeft.position.set(5.3, 0, -3.15);
  group.add(effigyLeft);

  const effigyRight = createPaperEffigyFigure(0x8e2c2b);
  effigyRight.position.set(8.3, 0, -3.15);
  group.add(effigyRight);

  const doorMarker = createHotspotMarker(0xcf563f);
  doorMarker.position.set(6.8, 2.75, -3.1);
  group.add(doorMarker);

  // Spirit Vision floating talisman strips
  const talTex = createTalismanDecalTexture('引魂归渡');
  [-1.2, 0.2, 1.6].forEach((tx, idx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.88),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true, side: THREE.DoubleSide })
    );
    m.position.set(tx, 1.2 + idx * 0.28, -4.6);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  const westHouse = createJiangnanShopBuilding(mats, {
    width: 5.6,
    height: 4.8,
    depth: 4.0,
    wallStyle: 'plaster',
    lanternStyle: 'paleWhite',
    warmWindows: true,
    recessedDoor: false,
    maxAnisotropy: ctx.maxAnisotropy,
    lanternsOut: lanterns,
    phaseSeed: 3.1,
  });
  westHouse.position.set(-8.2, 0, -6.2);
  group.add(westHouse);

  const willow1 = createStylizedTree('willow', mats);
  willow1.position.set(-4.6, 0, -4.2);
  group.add(willow1);

  const willow2 = createStylizedTree('willow', mats);
  willow2.position.set(11.6, 0, -4.5);
  group.add(willow2);

  [-8.6, 8.8].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.2);
    p.position.set(fx, 0, 5.05);
    group.add(p);
  });

  const elderPair = createTownsfolkNpcSprites('elder');
  disposables.push(elderPair);
  const elderSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: elderPair.surface, transparent: true, alphaTest: 0.1 })
  );
  elderSprite.scale.set(1.22, 1.84, 1);
  const elderY = bridgeHeightAt(1.2);
  elderSprite.position.set(1.2, elderY + 0.92, -0.5);
  group.add(elderSprite);

  const elderShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.52),
    new THREE.MeshBasicMaterial({
      map: ctx.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  elderShadow.rotation.x = -Math.PI / 2;
  elderShadow.position.set(1.2, elderY + 0.03, -0.5);
  group.add(elderShadow);

  npcBillboards.push({
    sprite: elderSprite,
    surfaceTex: elderPair.surface,
    spiritTex: elderPair.spirit,
  });

  const markers = [signMarker, doorMarker];

  return {
    group,
    bounds: { minX: -10.5, maxX: 10.6, minZ: -1.9, maxZ: 2.05 },
    getGroundHeight: (x: number, _z: number) => bridgeHeightAt(x),
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards,
    update: (elapsed: number, delta: number, isSpirit: boolean, isRain: boolean) => {
      // Animate flowing canal water UVs
      waterTex.map.offset.y = (elapsed * 0.11) % 1;
      waterTex.map.offset.x = Math.sin(elapsed * 0.35) * 0.04;
      if (waterTex.normalMap) {
        waterTex.normalMap.offset.copy(waterTex.map.offset);
      }
      waterMat.emissiveIntensity = 0.35 + Math.sin(elapsed * 1.8) * 0.14;
      waterMat.color.setHex(isSpirit ? 0x361820 : 0x3b6370);

      // Drift glowing lotus river lanterns along the canal
      for (const l of lotusLanterns) {
        l.grp.position.z += l.speed * delta;
        if (l.grp.position.z > 7.5) l.grp.position.z = -14.5;
        l.grp.position.x = l.baseX + Math.sin(elapsed * 0.8 + l.phase) * 0.28;
        l.grp.position.y = -1.01 + Math.sin(elapsed * 2.2 + l.phase) * 0.025;
        l.halo.color.setHex(isSpirit ? 0xd93838 : 0xffa652);
        l.halo.opacity = (isSpirit ? 0.72 : 0.52) + Math.sin(elapsed * 4.5 + l.phase) * 0.1;
      }

      // Rain ripples on canal surface
      for (const r of waterRipples) {
        if (!isRain) {
          r.mat.opacity = 0;
          continue;
        }
        const cycle = (elapsed * 1.15 + r.phase) % 1;
        const scale = 0.3 + cycle * 1.35;
        r.mesh.scale.set(scale, scale, 1);
        r.mat.opacity = (1 - cycle) * 0.52;
      }

      // Subtle eerie head turn of the smiling paper effigies in Spirit Vision
      effigyLeft.rotation.y = isSpirit ? Math.sin(elapsed * 1.5) * 0.25 : 0;
      effigyRight.rotation.y = isSpirit ? -Math.sin(elapsed * 1.5) * 0.25 : 0;
      markers.forEach((m, i) => {
        m.rotation.y = elapsed * 1.3 + i;
        m.position.y = (i === 0 ? 2.45 : 2.75) + Math.sin(elapsed * 2.1 + i) * 0.08;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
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
