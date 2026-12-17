import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, NpcBillboardRig } from './types';
import { createCanalWaterTextures, createFlagstoneTextures, createLanternHaloTexture, createRainRippleTexture } from '../engine/proceduralTextures';
import { createTownsfolkNpcSprites } from '../engine/pixelSprites';
import { createJiangnanShopBuilding, createZoneKit, disposeZoneGroup } from './archBuilders';

function createPaperEffigy(robeHex: number, trimHex: number): THREE.Group {
  const fig = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: robeHex, roughness: 0.92, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.88 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xe3ddd1, roughness: 0.94 });
  const inkMat = new THREE.MeshStandardMaterial({ color: 0x151417, roughness: 0.92 });
  // Rigid folded-paper lower skirt + narrow angular torso
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.82, 4), robeMat);
  skirt.rotation.y = Math.PI / 4; skirt.position.y = 0.42; skirt.castShadow = true;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.16), robeMat);
  torso.position.y = 1.04; torso.castShadow = true;
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.18), trimMat);
  sash.position.y = 0.82;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.175), trimMat);
  collar.position.y = 1.25;
  fig.add(skirt, torso, sash, collar);
  // Stiff slightly-raised paper sleeves & pale paper hands
  for (const s of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), robeMat);
    sleeve.position.set(s * 0.22, 1.03, 0.06); sleeve.rotation.set(-0.34, 0, s * 0.18);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, 0.04), paperMat);
    hand.position.set(s * 0.26, 0.84, 0.15);
    fig.add(sleeve, hand);
  }
  // Elongated ghostly pale paper head + black round skullcap (圆瓜皮帽)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), paperMat);
  head.scale.set(0.86, 1.18, 0.78); head.position.y = 1.44;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), inkMat);
  cap.scale.set(0.92, 0.82, 0.86); cap.position.y = 1.52;
  const capRim = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.116, 0.036, 10), inkMat);
  capRim.position.y = 1.52;
  const capKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0xa92222 }));
  capKnot.position.y = 1.62;
  fig.add(head, cap, capRim, capKnot);
  // Hollow black void eyes, unnatural rouge dots, rigid thin crimson smile
  const blush = new THREE.MeshBasicMaterial({ color: 0xb62626 }), voidEye = new THREE.MeshBasicMaterial({ color: 0x090808 });
  for (const cx of [-0.042, 0.042]) {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.016, 8), voidEye); eye.position.set(cx, 1.46, 0.098);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), blush); cheek.position.set(cx * 1.45, 1.41, 0.094);
    fig.add(eye, cheek);
  }
  const smile = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.009), blush);
  smile.position.set(0, 1.375, 0.097);
  fig.add(smile);
  return fig;
}

export function buildPaperShopZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const k = createZoneKit(ctx);
  const npcBillboards: NpcBillboardRig[] = [];
  const disposables: { dispose: () => void }[] = [];

  const fl = createFlagstoneTextures(ctx.maxAnisotropy);
  for (const t of [fl.map, fl.bumpMap, fl.roughnessMap, fl.normalMap]) t?.repeat.set(12, 4);
  const bankMat = new THREE.MeshStandardMaterial({ map: fl.map, normalMap: fl.normalMap, normalScale: new THREE.Vector2(0.85, 0.85), bumpMap: fl.bumpMap, bumpScale: 0.05, roughnessMap: fl.roughnessMap, roughness: 0.75, metalness: 0.1 });
  k.wetMaterials.push(bankMat);

  // Flowing canal water
  const waterTex = createCanalWaterTextures(ctx.maxAnisotropy);
  waterTex.map.repeat.set(4, 14); waterTex.normalMap?.repeat.set(4, 14);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex.map, normalMap: waterTex.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), color: 0x253c45, emissive: 0x061014, roughness: 0.14, metalness: 0.55 });
  const waterPlane = k.add(new THREE.Mesh(new THREE.PlaneGeometry(14, 48, 16, 16), waterMat), 0, -1.05, -2);
  waterPlane.rotation.x = -Math.PI / 2; waterPlane.receiveShadow = true;

  // Floating lotus river lanterns
  const lotusHaloTex = createLanternHaloTexture();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x1d3424, roughness: 0.82 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf4c082, emissive: 0xe87d32, emissiveIntensity: 1.45, roughness: 0.5 });
  const lotusLanterns = [
    { x: -1.6, z: -7.5, speed: 0.42, phase: 0.3 }, { x: 0.9, z: -3.2, speed: 0.36, phase: 1.9 },
    { x: -0.7, z: 3.1, speed: 0.48, phase: 3.5 }, { x: 1.7, z: -11.4, speed: 0.38, phase: 4.8 },
  ].map((cfg) => {
    const grp = k.add(new THREE.Group(), cfg.x, -1.01, cfg.z);
    grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 8), padMat));
    const pet = k.add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), petalMat), 0, 0.09, 0, grp);
    pet.rotation.x = Math.PI;
    const halo = new THREE.SpriteMaterial({ map: lotusHaloTex, color: 0xff9a44, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = k.add(new THREE.Sprite(halo), 0, 0.18, 0, grp);
    sp.scale.set(0.95, 0.95, 1);
    return { grp, baseX: cfg.x, speed: cfg.speed, phase: cfg.phase, halo };
  });

  // Canal rain-ripple rings
  const rippleTex = createRainRippleTexture();
  const waterRipples = Array.from({ length: 8 }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: rippleTex, transparent: true, opacity: 0, depthWrite: false });
    const mesh = k.add(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), mat), -2.4 + (i % 4) * 1.6, -1.02, -9.5 + Math.floor(i / 4) * 7.5);
    mesh.rotation.x = -Math.PI / 2;
    return { mesh, mat, phase: i * 0.73 };
  });

  for (const bx of [-11.4, 11.4]) k.box(16, 1.35, 18, bankMat, bx, -0.68, 0.5, k.group, false, true);

  // Walkable stone arch bridge
  const bridgeHeightAt = (x: number) => {
    const ax = Math.abs(x);
    if (ax >= 3.6) return 0;
    const t = Math.cos((ax / 3.6) * (Math.PI / 2));
    return t * t * 1.18;
  };
  const segW = 7.2 / 12;
  for (let i = 0; i < 12; i++) {
    const cx = -3.6 + (i + 0.5) * segW, cy = bridgeHeightAt(cx);
    const slope = Math.atan2(bridgeHeightAt(cx + segW * 0.45) - bridgeHeightAt(cx - segW * 0.45), segW * 0.9);
    const slab = k.box(segW + 0.08, 0.36, 3.8, k.mats.stonePlinth, cx, cy - 0.18, 0.5, k.group, true, true);
    slab.rotation.z = slope;
    for (const rz of [-1.25, 2.25]) {
      const rail = k.box(segW + 0.06, 0.72, 0.22, k.mats.greyBrick, cx, cy + 0.36, rz, k.group, true);
      rail.rotation.z = slope;
    }
  }
  [-3.4, 3.4].forEach((bx, i) => {
    k.box(0.32, 2.3, 0.32, k.mats.stonePlinth, bx, 1.15, -1.25, k.group, true);
    k.addLantern('paleWhite', true, i * 2.1, bx, 2.32, -0.95);
  });

  // Past warmth night-lantern post
  const signPost = k.add(new THREE.Group(), -5.4, 0, -2.1);
  k.cyl(0.08, 0.1, 2.5, 8, k.mats.darkWood, 0, 1.25, 0, signPost);
  k.addPlaque('夜航护灯牌', '民国廿五年 · 桥头护灯会', 'chalkboard', 1.18, 0.75, 0.08, 0, 1.65, 0.12, signPost);
  k.addMarker(-5.4, 2.45, -1.9, 0xe0bd78);

  // Paper shop + slender Chinese funerary paper servants (中式纸扎童男女) + west house
  const paperShop = k.add(createJiangnanShopBuilding(k.mats, { width: 6.4, height: 5.5, depth: 4.4, wallStyle: 'greyBrick', signTitle: '往生纸扎', signSubtitle: '冥器扎作 · 孙记老铺', signStyle: 'whiteFuneral', lanternStyle: 'paleWhite', warmWindows: false, withLight: true, maxAnisotropy: ctx.maxAnisotropy, lanternsOut: k.lanterns, phaseSeed: 0.8 }), 6.8, 0, -5.8);
  ctx.assetLoader.trySwapSlotWithGlb('canal_paper_shop', k.group, paperShop);
  const effigyL = k.add(createPaperEffigy(0xcfc8bc, 0x26262c), 5.3, 0, -3.15);
  const effigyR = k.add(createPaperEffigy(0x6b1d1d, 0x1c1817), 8.3, 0, -3.15);
  k.addMarker(6.8, 2.75, -3.1, 0xcf563f);

  k.add(createJiangnanShopBuilding(k.mats, { width: 5.6, height: 4.8, depth: 4.0, wallStyle: 'plaster', lanternStyle: 'paleWhite', warmWindows: true, recessedDoor: false, maxAnisotropy: ctx.maxAnisotropy, lanternsOut: k.lanterns, phaseSeed: 3.1 }), -8.2, 0, -6.2);
  k.addSpiritTalismans('引魂归渡', [[-1.2, 1.2, -4.6], [0.2, 1.48, -4.6], [1.6, 1.76, -4.6]], 0.42, 0.88, true);
  k.addTrees([['willow', -4.6, 0, -4.2], ['willow', 11.6, 0, -4.5]]);
  k.addForegroundPillars([-8.6, 8.8], 5.2, 5.05);

  // Bridge elder townsfolk sprite (grounded on flat stone bank at exact 1.85m)
  const elderPair = createTownsfolkNpcSprites('elder');
  disposables.push(elderPair);
  const elderSp = k.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: elderPair.surface, transparent: true, alphaTest: 0.1 })), 4.2, 0.925, -1.5);
  elderSp.scale.set(1.2, 1.85, 1);
  const elderSh = k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.52), new THREE.MeshBasicMaterial({ map: ctx.contactShadowTex, transparent: true, depthWrite: false, opacity: 0.65 })), 4.2, 0.03, -1.5);
  elderSh.rotation.x = -Math.PI / 2;
  npcBillboards.push({ sprite: elderSp, surfaceTex: elderPair.surface, spiritTex: elderPair.spirit });

  return {
    group: k.group, bounds: { minX: -10.5, maxX: 10.6, minZ: -1.9, maxZ: 2.05 }, getGroundHeight: (x) => bridgeHeightAt(x),
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards,
    update: (elapsed, delta, isSpirit, isRain) => {
      waterTex.map.offset.set(Math.sin(elapsed * 0.35) * 0.04, (elapsed * 0.11) % 1);
      waterTex.normalMap?.offset.copy(waterTex.map.offset);
      waterMat.emissiveIntensity = 0.35 + Math.sin(elapsed * 1.8) * 0.14;
      waterMat.color.setHex(isSpirit ? 0x361820 : 0x3b6370);
      for (const l of lotusLanterns) {
        l.grp.position.z += l.speed * delta;
        if (l.grp.position.z > 7.5) l.grp.position.z = -14.5;
        l.grp.position.x = l.baseX + Math.sin(elapsed * 0.8 + l.phase) * 0.28;
        l.grp.position.y = -1.01 + Math.sin(elapsed * 2.2 + l.phase) * 0.025;
        l.halo.color.setHex(isSpirit ? 0xd93838 : 0xffa652);
        l.halo.opacity = (isSpirit ? 0.72 : 0.52) + Math.sin(elapsed * 4.5 + l.phase) * 0.1;
      }
      for (const r of waterRipples) {
        if (!isRain) { r.mat.opacity = 0; continue; }
        const c = (elapsed * 1.15 + r.phase) % 1, sc = 0.3 + c * 1.35;
        r.mesh.scale.set(sc, sc, 1); r.mat.opacity = (1 - c) * 0.52;
      }
      effigyL.rotation.y = isSpirit ? Math.sin(elapsed * 1.5) * 0.25 : 0;
      effigyR.rotation.y = isSpirit ? -Math.sin(elapsed * 1.5) * 0.25 : 0;
      k.animateMarkers(elapsed, 1.3);
    },
    dispose: () => disposeZoneGroup(k.group, disposables),
  };
}
