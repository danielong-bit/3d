import {tiledRoof} from './craft';
import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createLatticeWindowTexture,
  createPixelSmokeTexture,
  createRoofTileTexture,
  createSignboardTexture,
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
 * ② 古寺·密宗古刹（完整内院 + 左侧宝塔 + 月洞门 + 后院渗雾古井 + 演化大雄宝殿）
 * - High vermilion walls & towering Grand Mahavira Hall doors (evolving across templeStage 0 -> 1 [ash] -> 2 [blood-seeping & open])
 * - Left-side multi-tier Buddhist Pagoda silhouette
 * - Central inner courtyard heavy Bronze Incense Censer (STRICTLY NO outdoor kneeling cushions!)
 * - Eastern circular Moon Gate (月洞门) leading to Rear Courtyard ruins & mist-seeping Ancient Well (渗雾古井)
 * - Past warmth charity-tea pavilion plaque (民国廿二年旧义茶亭)
 */
export function buildTempleZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  const redWallTex = createBrickWallTextures(ctx.maxAnisotropy, 'templeRed');
  redWallTex.map.repeat.set(6, 2);
  redWallTex.bumpMap?.repeat.set(6, 2);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(16, 8);
  flagstoneTex.bumpMap?.repeat.set(16, 8);
  flagstoneTex.roughnessMap?.repeat.set(16, 8);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(6, 2);

  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({ map: greyBrickTex.map, roughness: 0.88 }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0xc2b9a8, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({
      map: redWallTex.map,
      normalMap: redWallTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      bumpMap: redWallTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.84,
    }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x52555c, roughness: 0.84 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.7 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.48 }),
    roofTile: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      normalMap: roofTex.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.56,
      metalness: 0.18,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      map: createLatticeWindowTexture(ctx.maxAnisotropy, true),
      roughness: 0.55,
    }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: createLatticeWindowTexture(ctx.maxAnisotropy, false),
      roughness: 0.65,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({
      color: 0x7a6845,
      roughness: 0.34,
      metalness: 0.84,
    }),
  };

  const courtyardMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    normalMap: flagstoneTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.05,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.8,
    metalness: 0.08,
  });
  wetMaterials.push(courtyardMat);

  // Lower outer approach terrace
  const lowerGround = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), courtyardMat);
  lowerGround.rotation.x = -Math.PI / 2;
  lowerGround.position.set(0, 0, 5.5);
  lowerGround.receiveShadow = true;
  group.add(lowerGround);

  // Upper inner courtyard & rear well courtyard terrace (+0.85m)
  const upperTerrace = new THREE.Mesh(new THREE.BoxGeometry(50, 0.85, 17), courtyardMat);
  upperTerrace.position.set(0, 0.425, -8.5);
  upperTerrace.receiveShadow = true;
  group.add(upperTerrace);

  // Ceremonial stone staircase
  const stepCount = 5;
  for (let i = 0; i < stepCount; i++) {
    const sy = ((i + 1) / stepCount) * 0.85;
    const sz = 1.45 - i * 0.44;
    const step = new THREE.Mesh(new THREE.BoxGeometry(29, sy, 0.5), mats.stonePlinth);
    step.position.set(0, sy / 2, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  const getGroundHeight = (_x: number, z: number): number => {
    // Match the tread tops and the actual front edge of the upper terrace.
    if(z<=0)return .85;
    return .17 * Math.max(0, Math.min(5, Math.floor((1.70-z)/.44)+1));
  };

  // High Vermilion Perimeter Walls
  [-11.5, 12.2].forEach((wx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(13.0, 5.1, 0.9), mats.templeRedWall);
    wall.position.set(wx, 0.85 + 2.55, -6.8);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const coping = tiledRoof(13.4,1.35,0.30);
    coping.position.set(wx, 0.85 + 5.2, -6.8);
    group.add(coping);
  });

  // ====== Grand Mahavira Hall & Evolving Doors (大雄宝殿巍峨大门) ======
  const grandHall = new THREE.Group();
  grandHall.position.set(0, 0.85, -6.8);

  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.2, 3.6), mats.templeRedWall);
  hallBody.position.y = 3.1;
  hallBody.castShadow = true;
  hallBody.receiveShadow = true;
  grandHall.add(hallBody);

  // Dark sanctum interior behind the double doors (revealed when templeStage === 2)
  const sanctumVoid = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 3.9, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0x1a0607,
      emissive: new THREE.Color(0x5c1111),
      emissiveIntensity: 0.45,
    })
  );
  sanctumVoid.position.set(0, 1.95, 1.52);
  grandHall.add(sanctumVoid);

  // Left & Right hinged Grand Doors (swing open at templeStage === 2)
  const doorMat = new THREE.MeshStandardMaterial({
    map: redWoodTex,
    roughness: 0.5,
  });
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.75, 0, 1.72);
  const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.72, 3.85, 0.22), doorMat);
  leftLeaf.position.set(0.86, 1.925, 0);
  leftDoorPivot.add(leftLeaf);
  grandHall.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.75, 0, 1.72);
  const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.72, 3.85, 0.22), doorMat);
  rightLeaf.position.set(-0.86, 1.925, 0);
  rightDoorPivot.add(rightLeaf);
  grandHall.add(rightDoorPivot);

  // Stage 1 ash overlay & Stage 2 blood-seeping streaks on the doors
  const ashOverlayMat = new THREE.MeshBasicMaterial({
    color: 0x62666b,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ashOverlay = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.9), ashOverlayMat);
  ashOverlay.position.set(0, 1.95, 1.88);
  grandHall.add(ashOverlay);

  const bloodSeepMat = new THREE.MeshBasicMaterial({
    color: 0x8f1215,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const bloodSeep = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.7), bloodSeepMat);
  bloodSeep.position.set(0, 1.9, 1.9);
  grandHall.add(bloodSeep);

  // Columns & Double-Tier Sweeping Temple Roofs
  [-3.8, -2.1, 2.1, 3.8].forEach((cx) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 5.6, 10),
      mats.lacquerRedWood
    );
    col.position.set(cx, 2.8, 2.02);
    col.castShadow = true;
    grandHall.add(col);
  });

  const lowerRoof = tiledRoof(11.8,5.2,1.14);
  lowerRoof.position.set(0, 6.0, 0.45);
  lowerRoof.castShadow = true;
  grandHall.add(lowerRoof);

  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.9, 2.8), mats.templeRedWall);
  upperBody.position.set(0, 7.0, 0);
  grandHall.add(upperBody);

  const upperRoof = tiledRoof(9.4,4.4,0.97);
  upperRoof.position.set(0, 8.15, 0.25);
  upperRoof.castShadow = true;
  grandHall.add(upperRoof);

  const templeSignTex = createSignboardTexture(
    '大雄宝殿',
    '密宗古刹 · 极乐法门',
    'crimsonTemple',
    ctx.maxAnisotropy
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: templeSignTex, roughness: 0.55, metalness: 0.2 })
  );
  plaque.position.set(0, 4.9, 2.2);
  grandHall.add(plaque);

  [-2.8, 2.8].forEach((lx, idx) => {
    const { group: lGroup, rig } = createLantern('templeGold', true, idx * 1.9);
    lGroup.position.set(lx, 5.4, 2.45);
    grandHall.add(lGroup);
    lanterns.push(rig);
  });

  group.add(grandHall);
  ctx.assetLoader.trySwapSlotWithGlb('temple_grand_hall', group, grandHall);

  // Spirit Vision blood-seal talismans across Grand Hall doors
  const sealTex = createTalismanDecalTexture('三印血封');
  [-0.95, 0, 0.95].forEach((sx, idx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 1.48),
      new THREE.MeshBasicMaterial({ map: sealTex, transparent: true })
    );
    m.position.set(sx, 2.95, -4.82);
    m.rotation.z = (idx - 1) * 0.12;
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // ====== Left-Side 5-Tier Pagoda Silhouette (左侧宝塔轮廓) ======
  const pagoda = new THREE.Group();
  pagoda.position.set(-10.2, 0.85, -16.5);
  for (let tier = 0; tier < 5; tier++) {
    const w = 3.6 - tier * 0.45;
    const y = tier * 2.35;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.5, 1.95, 8), mats.greyBrick);
    body.position.y = y + 1.0;
    pagoda.add(body);

    const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 0.78, 8), mats.roofTile);
    eave.position.y = y + 2.18;
    pagoda.add(eave);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.3, 6), mats.bronzeMetal);
  spire.position.y = 12.8;
  pagoda.add(spire);
  group.add(pagoda);

  // ====== Central Inner Courtyard Bronze Incense Censer (青铜大香炉 — STRICTLY NO OUTDOOR KNEELING CUSHIONS!) ======
  const censer = new THREE.Group();
  censer.position.set(0, 0.85, -1.2);

  const censerPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.32, 0.42, 8),
    mats.stonePlinth
  );
  censerPedestal.position.y = 0.21;
  censerPedestal.receiveShadow = true;
  censer.add(censerPedestal);

  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.78, 8), mats.bronzeMetal);
    leg.position.set(Math.cos(angle) * 0.56, 0.78, Math.sin(angle) * 0.56);
    leg.castShadow = true;
    censer.add(leg);
  }

  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.68, 0.92, 14), mats.bronzeMetal);
  belly.position.y = 1.42;
  belly.castShadow = true;
  censer.add(belly);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 8, 18), mats.bronzeMetal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.88;
  censer.add(rim);

  [-0.96, 0.96].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), mats.bronzeMetal);
    ear.position.set(ex, 1.75, 0);
    censer.add(ear);
  });

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a24,
    emissive: new THREE.Color(0xd94b22),
    emissiveIntensity: 0.75,
    roughness: 0.95,
  });
  const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.12, 12), emberMat);
  ashBed.position.y = 1.82;
  censer.add(ashBed);

  // Rising pixel-feel incense smoke puffs (青灰香烟 -> [Q]灵视下异化为幽红引魂烟)
  const smokeTex = createPixelSmokeTexture();
  const smokePuffs: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number; drift: number }[] = [];
  for (let s = 0; s < 22; s++) {
    const sMat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0x99aeb5,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const puff = new THREE.Sprite(sMat);
    puff.position.set(0, 1.98, 0);
    censer.add(puff);
    smokePuffs.push({
      sprite: puff,
      mat: sMat,
      phase: s / 22,
      drift: ((s % 5) - 2) * 0.14,
    });
  }

  group.add(censer);

  // ====== Eastern Moon Gate (通往后院的月洞门) + Rear Courtyard Mist-Seeping Ancient Well (渗雾古井) ======
  const moonWall = new THREE.Group();
  moonWall.position.set(5.4, 0.85, -2.5);
  const moonRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.28, 8, 22),
    mats.templeRedWall
  );
  moonRing.position.y = 1.7;
  moonRing.rotation.y = Math.PI / 2;
  moonWall.add(moonRing);

  const moonCap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 3.8), mats.roofTile);
  moonCap.position.y = 3.55;
  moonWall.add(moonCap);
  group.add(moonWall);

  // Rear Courtyard Ancient Well (x = 8.4, z = -2.4)
  const well = new THREE.Group();
  well.position.set(8.4, 0.85, -2.4);

  const wellRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.05, 0.92, 12, 1, true),
    mats.stonePlinth
  );
  wellRim.position.y = 0.46;
  wellRim.castShadow = true;
  well.add(wellRim);

  const wellLip = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 16), mats.stonePlinth);
  wellLip.rotation.x = Math.PI / 2;
  wellLip.position.y = 0.92;
  well.add(wellLip);

  const wellAbyss = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 12),
    new THREE.MeshBasicMaterial({ color: 0x09070a })
  );
  wellAbyss.rotation.x = -Math.PI / 2;
  wellAbyss.position.y = 0.75;
  well.add(wellAbyss);

  // Rising dark mist ring above the ancient well
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x4b5b63,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const wellMist = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.6, 10, 1, true), mistMat);
  wellMist.position.y = 1.45;
  well.add(wellMist);

  group.add(well);

  // Past Warmth Prop: 旧义茶亭残匾 (x = -7.8, z = 2.0)
  const teaPlaqueGroup = new THREE.Group();
  teaPlaqueGroup.position.set(-7.8, 0, 2.0);
  const teaPlaqueTex = createSignboardTexture('旧义茶亭', '民国廿二年 · 施茶不取分文', 'chalkboard', ctx.maxAnisotropy);
  const teaPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.65, 0.1),
    new THREE.MeshStandardMaterial({ map: teaPlaqueTex, roughness: 0.9 })
  );
  teaPlaque.position.set(0, 0.72, 0);
  teaPlaque.rotation.z = 0.14;
  teaPlaque.rotation.x = -0.22;
  teaPlaque.castShadow = true;
  teaPlaqueGroup.add(teaPlaque);
  group.add(teaPlaqueGroup);

  // Ancient cypress trees
  [
    [-9.6, 0, 0.8],
    [10.2, 0, 1.0],
    [-9.2, 0.85, -4.4],
    [11.4, 0.85, -4.2],
  ].forEach(([tx, ty, tz]) => {
    const tree = createStylizedTree('cypress', mats);
    tree.position.set(tx, ty, tz);
    group.add(tree);
  });

  [-9.5, 9.5].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.5);
    p.position.set(fx, 0, 6.2);
    group.add(p);
  });

  const teaMarker = createHotspotMarker(0xe0bd78);
  teaMarker.position.set(-7.8, 1.8, 2.0);
  group.add(teaMarker);

  const censerMarker = createHotspotMarker(0xd6894b);
  censerMarker.position.set(0, 3.25, -1.2);
  group.add(censerMarker);

  const wellMarker = createHotspotMarker(0x88b4c9);
  wellMarker.position.set(8.4, 3.05, -2.4);
  group.add(wellMarker);

  const gateMarker = createHotspotMarker(0xc93b33);
  gateMarker.position.set(0, 4.15, -4.5);
  group.add(gateMarker);

  const markers = [teaMarker, censerMarker, wellMarker, gateMarker];

  return {
    group,
    bounds: { minX: -12.8, maxX: 12.8, minZ: -4.2, maxZ: 4.5 },
    getGroundHeight,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number, delta: number, isSpirit: boolean, _isRain: boolean, templeStage: number) => {
      emberMat.emissiveIntensity = (isSpirit ? 1.55 : 0.72) + Math.sin(elapsed * 3.1) * 0.22;
      wellMist.rotation.y = elapsed * 0.55;
      mistMat.color.setHex(isSpirit ? 0x6e1a20 : 0x4b5b63);

      // Animate rising bronze censer incense smoke
      for (const p of smokePuffs) {
        const life = (elapsed * 0.24 + p.phase) % 1;
        p.sprite.position.y = 1.98 + life * 3.6;
        p.sprite.position.x = Math.sin(elapsed * 1.3 + p.phase * 9) * (0.14 + life * 0.42) + p.drift * life;
        p.sprite.position.z = Math.cos(elapsed * 1.1 + p.phase * 7) * (0.1 + life * 0.25);
        const sc = 0.26 + life * 0.85;
        p.sprite.scale.set(sc, sc, 1);
        p.mat.color.setHex(isSpirit ? 0xc4252d : 0x99aeb5);
        const fadeIn = Math.min(1, life * 4);
        const fadeOut = 1 - life;
        p.mat.opacity = fadeIn * fadeOut * (isSpirit ? 0.62 : 0.44);
      }

      // Evolve Grand Mahavira Hall Doors based on templeStage (0 -> 1 ash -> 2 blood-seeping & open!)
      ashOverlayMat.opacity = templeStage >= 1 ? 0.35 : 0;
      bloodSeepMat.opacity = templeStage >= 2 ? 0.45 + Math.sin(elapsed * 2.2) * 0.1 : 0;
      const targetDoorOpen = templeStage >= 2 ? 0.95 : 0;
      leftDoorPivot.rotation.y = THREE.MathUtils.damp(leftDoorPivot.rotation.y, -targetDoorOpen, 3.5, delta);
      rightDoorPivot.rotation.y = THREE.MathUtils.damp(rightDoorPivot.rotation.y, targetDoorOpen, 3.5, delta);

      markers.forEach((m, i) => {
        m.rotation.y = elapsed * 1.3 + i;
        const baseY = i === 0 ? 1.8 : i === 1 ? 3.25 : i === 2 ? 3.05 : 4.15;
        m.position.y = baseY + Math.sin(elapsed * 2.2 + i) * 0.08;
      });
    },
    dispose: () => {
      smokeTex.dispose();
      smokePuffs.forEach((p) => p.mat.dispose());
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
