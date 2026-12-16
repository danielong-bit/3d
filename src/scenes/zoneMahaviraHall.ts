import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
  createSignboardTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import { createLantern } from './archBuilders';

export interface MahaviraBossVisualState {
  phase: 0 | 1 | 2 | 3 | 4;
  sealedAnchors: boolean[]; // length 3
  trueEffigyIndex: number; // 0..2
  inspectedEffigies: boolean[]; // length 3
  shockwave: {
    active: boolean;
    x: number;
    z: number;
    progress: number; // 0..1
    radius: number;
  };
}

export const MAHAVIRA_ANCHOR_POSITIONS: { x: number; z: number; label: string }[] = [
  { x: -5.2, z: 1.6, label: '左殿血肉锚点' },
  { x: 0.0, z: 3.1, label: '中庭血肉锚点' },
  { x: 5.2, z: 1.6, label: '右殿血肉锚点' },
];

export const MAHAVIRA_EFFIGY_POSITIONS: { x: number; z: number; label: string }[] = [
  { x: -5.4, z: 1.4, label: '西侧笑脸纸替' },
  { x: 0.0, z: 3.6, label: '中庭笑脸纸替' },
  { x: 5.4, z: 1.4, label: '东侧笑脸纸替' },
];

export interface MahaviraZoneResult extends ZoneSceneResult {
  syncBossVisuals: (boss: MahaviraBossVisualState, playerX: number, playerZ: number, lampLit: boolean) => void;
}

/**
 * 殿 大雄宝殿（第 5 幕独立 3D 室内空间）
 * - 高大朱红殿柱、摇曳经幡、大殿地面异变蒲团
 * - 深处莲台端坐巨型金佛像（开启 [Q] 灵视或进入 Boss 战时裂开显露 Stage 3 血肉骨塔与千手肉佛）
 * - 顶部洒落压迫感十足的体积光束
 * - 内置三阶段 Boss 战 3D 机关：红色执念冲击波预警圈、3 处灵视发光血肉锚点、3 具油灯照真伪纸人替身
 */
export function buildMahaviraHallZone(ctx: ZoneBuildContext): MahaviraZoneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const disposables: { dispose: () => void }[] = [];

  const floorTex = createFlagstoneTextures(ctx.maxAnisotropy);
  floorTex.map.repeat.set(10, 8);
  floorTex.bumpMap?.repeat.set(10, 8);
  floorTex.roughnessMap?.repeat.set(10, 8);

  const wallTex = createBrickWallTextures(ctx.maxAnisotropy, 'templeRed');
  wallTex.map.repeat.set(6, 2);
  wallTex.bumpMap?.repeat.set(6, 2);

  const woodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');
  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const plaqueTex = createSignboardTexture('大雄宝殿', '万念归空 · 极乐莲台', 'crimsonTemple', ctx.maxAnisotropy);
  const bannerTexA = createSignboardTexture('南无', '极乐净土', 'goldBlack', ctx.maxAnisotropy);
  const bannerTexB = createSignboardTexture('破执', '明灯照迷', 'crimsonTemple', ctx.maxAnisotropy);

  disposables.push(
    floorTex.map,
    wallTex.map,
    woodTex,
    darkWoodTex,
    plaqueTex,
    bannerTexA,
    bannerTexB
  );
  if (floorTex.bumpMap) disposables.push(floorTex.bumpMap);
  if (floorTex.roughnessMap) disposables.push(floorTex.roughnessMap);
  if (wallTex.bumpMap) disposables.push(wallTex.bumpMap);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: floorTex.roughnessMap,
    color: 0x4a3d36,
    roughness: 0.45,
    metalness: 0.16,
  });
  wetMaterials.push(floorMat);

  const vermilionMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x82231e,
    roughness: 0.52,
    metalness: 0.08,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    color: 0x352218,
    roughness: 0.78,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.08,
    color: 0x4d211c,
    roughness: 0.84,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.28,
    metalness: 0.88,
    emissive: 0x382208,
    emissiveIntensity: 0.25,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd2c4b4,
    roughness: 0.62,
    metalness: 0.12,
    emissive: 0x2b0a0a,
    emissiveIntensity: 0.35,
  });
  const fleshCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x7b181c,
    roughness: 0.42,
    metalness: 0.12,
    emissive: 0x5c0c10,
    emissiveIntensity: 0.75,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x74231e,
    roughness: 0.86,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x57524c,
    roughness: 0.84,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xeae1cf,
    roughness: 0.75,
  });
  const bannerMatA = new THREE.MeshStandardMaterial({
    map: bannerTexA,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const bannerMatB = new THREE.MeshStandardMaterial({
    map: bannerTexB,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  disposables.push(
    floorMat,
    vermilionMat,
    darkWoodMat,
    wallMat,
    goldMat,
    boneMat,
    fleshCrimsonMat,
    cushionMat,
    stoneMat,
    paperMat,
    bannerMatA,
    bannerMatB
  );

  // ====== 1. Grand Hall Floor, Walls & Coffered Ceiling ======
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 18), floorMat);
  floor.position.set(0, -0.2, 0.5);
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 10.5, 0.8), wallMat);
  backWall.position.set(0, 5.2, -7.8);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10.5, 18), wallMat);
  leftWall.position.set(-11.4, 5.2, 0.5);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10.5, 18), wallMat);
  rightWall.position.set(11.4, 5.2, 0.5);
  group.add(rightWall);

  // Coffered timber ceiling beams
  for (let bz = -6.5; bz <= 5.5; bz += 3.0) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(23, 0.48, 0.55), darkWoodMat);
    beam.position.set(0, 8.2, bz);
    group.add(beam);
  }

  // Grand plaque above Buddha
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.35, 0.22),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.48 })
  );
  plaque.position.set(0, 7.1, -6.9);
  group.add(plaque);

  // ====== 2. Towering Vermilion Hall Pillars + Foreground Parallax Columns ======
  const pillarCoords: [number, number, number][] = [
    [-7.8, 0, -5.2],
    [7.8, 0, -5.2],
    [-8.2, 0, 0.6],
    [8.2, 0, 0.6],
    [-7.4, 0, 6.1], // foreground parallax occlusion pillars
    [7.4, 0, 6.1],
  ];
  pillarCoords.forEach(([px, py, pz]) => {
    const colGroup = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.55, 14), stoneMat);
    drum.position.y = 0.275;
    colGroup.add(drum);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 8.2, 14), vermilionMat);
    shaft.position.y = 4.3;
    shaft.castShadow = !ctx.isSoftwareGl;
    colGroup.add(shaft);

    const goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.24, 14), goldMat);
    goldRing.position.y = 7.4;
    colGroup.add(goldRing);

    colGroup.position.set(px, py, pz);
    group.add(colGroup);
  });

  // ====== 3. Swaying Esoteric Sutra Banners (摇曳经幡) ======
  const banners: { mesh: THREE.Mesh; phase: number }[] = [];
  [-5.6, -3.5, 3.5, 5.6].forEach((bx, idx) => {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 3.6),
      idx % 2 === 0 ? bannerMatA : bannerMatB
    );
    banner.position.set(bx, 5.4, -4.6 + (idx % 2) * 1.6);
    group.add(banner);
    banners.push({ mesh: banner, phase: idx * 1.4 });
  });

  // Sanctuary Lanterns flanking the hall
  [-5.8, 5.8].forEach((lx, i) => {
    const lantern = createLantern('templeGold', !ctx.isSoftwareGl && i === 0, i * 1.9);
    lantern.group.position.set(lx, 5.1, -2.4);
    group.add(lantern.group);
    lanterns.push(lantern.rig);
  });

  // ====== 4. Abnormal Indoor Kneeling Cushions (大殿地面异变蒲团) ======
  const cushionVeinMat = new THREE.MeshStandardMaterial({
    color: 0xa8181c,
    emissive: 0xd82820,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });
  disposables.push(cushionVeinMat);

  [-2.6, 0, 2.6].forEach((cx) => {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 16), cushionMat);
    cushion.position.set(cx, 0.11, -0.4);
    group.add(cushion);

    const veinRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.04, 6, 20), cushionVeinMat);
    veinRing.rotation.x = Math.PI / 2;
    veinRing.position.set(cx, 0.04, -0.4);
    group.add(veinRing);
    spiritOnlyObjects.push(veinRing);
  });

  // ====== 5. Overhead Volumetric Light Beams (压迫感体积光束) ======
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd78a,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(beamMat);

  const mainBeam = new THREE.Mesh(new THREE.ConeGeometry(4.4, 9.8, 20, 1, true), beamMat);
  mainBeam.position.set(0, 4.8, -4.6);
  group.add(mainBeam);

  const sanctuaryLight = new THREE.SpotLight(0xffcf7a, 4.8, 22, Math.PI / 4, 0.55, 1.3);
  sanctuaryLight.position.set(0, 8.8, -2.8);
  sanctuaryLight.target.position.set(0, 1.2, -5.2);
  group.add(sanctuaryLight);
  group.add(sanctuaryLight.target);

  // ====== 6. Lotus Pedestal + Splitting Golden Buddha + Stage 3 千手肉佛 ======
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, -5.3);
  group.add(altarGroup);

  // Stepped stone dais & lotus petals
  const dais1 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 4.2), stoneMat);
  dais1.position.y = 0.275;
  altarGroup.add(dais1);

  const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.2, 0.85, 16), goldMat);
  lotusBase.position.y = 0.95;
  altarGroup.add(lotusBase);

  for (let p = 0; p < 12; p++) {
    const ang = (p / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 5), goldMat);
    petal.position.set(Math.cos(ang) * 2.35, 1.08, Math.sin(ang) * 1.45);
    petal.rotation.z = -Math.cos(ang) * 0.42;
    petal.rotation.x = Math.sin(ang) * 0.35;
    altarGroup.add(petal);
  }

  // Front offering table + brass incense censer
  const offeringTable = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.9), darkWoodMat);
  offeringTable.position.set(0, 0.525, 2.95);
  altarGroup.add(offeringTable);

  const tableCenser = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.46, 12), goldMat);
  tableCenser.position.set(0, 1.28, 2.95);
  altarGroup.add(tableCenser);

  // Golden Buddha outer shell split into LEFT & RIGHT halves (physically splits open!)
  const shellLeft = new THREE.Group();
  const shellRight = new THREE.Group();
  altarGroup.add(shellLeft, shellRight);

  const buildShellHalf = (sign: -1 | 1, target: THREE.Group) => {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.6, 1.5), goldMat);
    torso.position.set(sign * 0.72, 2.75, 0.1);
    target.add(torso);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 10), goldMat);
    shoulder.position.set(sign * 1.32, 3.55, 0.05);
    target.add(shoulder);

    const knee = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.45), goldMat);
    knee.position.set(sign * 1.05, 1.68, 0.38);
    target.add(knee);

    const headHalf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 1.05), goldMat);
    headHalf.position.set(sign * 0.34, 4.65, 0.12);
    target.add(headHalf);
  };
  buildShellHalf(-1, shellLeft);
  buildShellHalf(1, shellRight);

  // Inner Stage 3 【血肉骨塔与千手肉佛】revealed inside the split shell!
  const eldritchCoreGroup = new THREE.Group();
  altarGroup.add(eldritchCoreGroup);

  // Tiered Bone Pagoda spine
  for (let t = 0; t < 4; t++) {
    const tierW = 1.35 - t * 0.22;
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(tierW * 0.72, tierW, 0.85, 8), boneMat);
    tier.position.y = 1.85 + t * 0.88;
    eldritchCoreGroup.add(tier);

    const eaves = new THREE.Mesh(new THREE.ConeGeometry(tierW * 1.28, 0.34, 8), fleshCrimsonMat);
    eaves.position.y = 2.32 + t * 0.88;
    eldritchCoreGroup.add(eaves);
  }

  // Glowing False-Buddha Core Relic inside chest cavity
  const coreHeartMat = new THREE.MeshStandardMaterial({
    color: 0xff5a42,
    emissive: 0xff2b1e,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  disposables.push(coreHeartMat);
  const coreHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), coreHeartMat);
  coreHeart.position.set(0, 3.05, 0.65);
  eldritchCoreGroup.add(coreHeart);

  // 16 Radiating Articulated Thousand-Arms Mandala Halo!
  const bossArms: { pivot: THREE.Group; baseAngle: number; side: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const side = i < 8 ? -1 : 1;
    const idx = i % 8;
    const angle = side * (0.28 + idx * 0.24);
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.45, 3.25, -0.35);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.9, 6), boneMat);
    upperArm.position.set(side * 0.95, 0.55, 0);
    upperArm.rotation.z = -angle;
    pivot.add(upperArm);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), goldMat);
    palm.position.set(side * 1.75, 1.0 + (idx - 3.5) * 0.22, 0.12);
    pivot.add(palm);

    eldritchCoreGroup.add(pivot);
    bossArms.push({ pivot, baseAngle: angle, side });
  }

  // ====== 7. Stage 1 Interactive 3D Props: Red Shockwave Telegraph + 3 Flesh Anchors ======
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0xff2a24,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockFillMat = new THREE.MeshBasicMaterial({
    color: 0xc91a16,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(shockRingMat, shockFillMat);

  const shockwaveGroup = new THREE.Group();
  shockwaveGroup.visible = false;
  const shockOuterRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 32), shockRingMat);
  shockOuterRing.rotation.x = -Math.PI / 2;
  shockOuterRing.position.y = 0.06;
  const shockInnerDisc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), shockFillMat);
  shockInnerDisc.rotation.x = -Math.PI / 2;
  shockInnerDisc.position.y = 0.05;
  shockwaveGroup.add(shockOuterRing, shockInnerDisc);
  group.add(shockwaveGroup);

  // 3 Flesh Anchors (visible in Spirit Vision during Phase 1; sealed turn golden)
  const anchorVisuals: {
    root: THREE.Group;
    orb: THREE.Mesh;
    orbMat: THREE.MeshStandardMaterial;
    talisman: THREE.Mesh;
  }[] = [];

  MAHAVIRA_ANCHOR_POSITIONS.forEach((pos) => {
    const root = new THREE.Group();
    root.position.set(pos.x, 0, pos.z);
    root.visible = false;

    const base = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 7), fleshCrimsonMat);
    base.position.y = 0.36;
    root.add(base);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xff3b2f,
      emissive: 0xff281c,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    disposables.push(orbMat);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), orbMat);
    orb.position.y = 1.12;
    root.add(orb);

    const talismanMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf6a,
      emissive: 0xd99b2a,
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide,
    });
    disposables.push(talismanMat);
    const talisman = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.76), talismanMat);
    talisman.position.set(0, 0.95, 0.35);
    talisman.visible = false;
    root.add(talisman);

    group.add(root);
    anchorVisuals.push({ root, orb, orbMat, talisman });
  });

  // ====== 8. Stage 2 Interactive 3D Props: 3 Smiling Lin Xiaozhan Paper Effigies ======
  const effigyVisuals: {
    root: THREE.Group;
    redThreads: THREE.Mesh;
    bloodShadow: THREE.Mesh;
    bodyMat: THREE.MeshStandardMaterial;
  }[] = [];

  const bloodShadowMat = new THREE.MeshBasicMaterial({
    color: 0xb8181c,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const redThreadMat = new THREE.MeshBasicMaterial({
    color: 0xff2f28,
    wireframe: true,
  });
  disposables.push(bloodShadowMat, redThreadMat);

  MAHAVIRA_EFFIGY_POSITIONS.forEach((pos) => {
    const root = new THREE.Group();
    root.position.set(pos.x, 0, pos.z);
    root.visible = false;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xede5d3,
      roughness: 0.72,
      emissive: 0x1a1510,
      emissiveIntensity: 0.2,
    });
    disposables.push(bodyMat);

    // Paper doll dress & head
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.35, 8), bodyMat);
    robe.position.y = 0.68;
    root.add(robe);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bodyMat);
    head.position.y = 1.52;
    root.add(head);

    // Subtle cheek blush dots
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xc92a2a });
    disposables.push(blushMat);
    [-0.1, 0.1].forEach((bx) => {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), blushMat);
      dot.position.set(bx, 1.5, 0.23);
      root.add(dot);
    });

    // True-core reveal elements (ONLY visible when illuminated closely by Lin's Oil Lamp!)
    const redThreads = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.65, 8, 3, true), redThreadMat);
    redThreads.position.y = 0.9;
    redThreads.visible = false;
    root.add(redThreads);

    const bloodShadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), bloodShadowMat);
    bloodShadow.rotation.x = -Math.PI / 2;
    bloodShadow.position.set(0, 0.04, -0.55);
    bloodShadow.visible = false;
    root.add(bloodShadow);

    group.add(root);
    effigyVisuals.push({ root, redThreads, bloodShadow, bodyMat });
  });

  // ====== 9. Stage 4 Golden Purification Dust Motes ======
  const goldMoteCount = 120;
  const goldPositions = new Float32Array(goldMoteCount * 3);
  for (let i = 0; i < goldMoteCount; i++) {
    goldPositions[i * 3] = (Math.random() - 0.5) * 18;
    goldPositions[i * 3 + 1] = Math.random() * 7.5;
    goldPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const goldMoteGeo = new THREE.BufferGeometry();
  goldMoteGeo.setAttribute('position', new THREE.BufferAttribute(goldPositions, 3));
  const goldMoteMat = new THREE.PointsMaterial({
    color: 0xffdf82,
    size: 0.15,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const goldMotes = new THREE.Points(goldMoteGeo, goldMoteMat);
  goldMotes.visible = false;
  group.add(goldMotes);
  disposables.push(goldMoteGeo, goldMoteMat);

  // Track latest Boss state synced from React/Engine
  let bossState: MahaviraBossVisualState = {
    phase: 0,
    sealedAnchors: [false, false, false],
    trueEffigyIndex: 1,
    inspectedEffigies: [false, false, false],
    shockwave: { active: false, x: 0, z: 2, progress: 0, radius: 2.3 },
  };
  let lastPlayerX = 0;
  let lastPlayerZ = 4.8;
  let lastLampLit = true;

  const syncBossVisuals = (
    boss: MahaviraBossVisualState,
    playerX: number,
    playerZ: number,
    lampLit: boolean
  ) => {
    bossState = boss;
    lastPlayerX = playerX;
    lastPlayerZ = playerZ;
    lastLampLit = lampLit;
  };

  return {
    group,
    bounds: { minX: -9.6, maxX: 9.6, minZ: -1.4, maxZ: 6.4 },
    getGroundHeight: () => 0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    syncBossVisuals,
    update: (elapsed: number, delta: number, isSpirit: boolean) => {
      // Sway sutra banners
      banners.forEach((b) => {
        b.mesh.rotation.z = Math.sin(elapsed * 1.45 + b.phase) * (bossState.phase > 0 ? 0.14 : 0.05);
      });

      // Split golden shell open in Spirit Vision OR Boss Phases 1..3
      const shellOpen = (isSpirit || bossState.phase >= 1) && bossState.phase !== 4;
      const targetSplit = shellOpen ? 2.05 : 0;
      shellLeft.position.x = THREE.MathUtils.damp(shellLeft.position.x, -targetSplit, 4.2, delta);
      shellRight.position.x = THREE.MathUtils.damp(shellRight.position.x, targetSplit, 4.2, delta);

      eldritchCoreGroup.visible = shellOpen || bossState.phase === 3;
      if (eldritchCoreGroup.visible) {
        coreHeart.rotation.y = elapsed * 1.8;
        coreHeart.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.12);
        bossArms.forEach((arm, idx) => {
          arm.pivot.rotation.z =
            Math.sin(elapsed * (bossState.phase >= 1 ? 2.8 : 1.5) + idx * 0.7) * 0.16;
        });
      }

      // Volumetric beam color & purification glow
      if (bossState.phase === 4) {
        beamMat.color.setHex(0xffe69c);
        beamMat.opacity = 0.34;
        sanctuaryLight.color.setHex(0xffe296);
        sanctuaryLight.intensity = 7.2;
        goldMotes.visible = true;
        const posAttr = goldMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < goldMoteCount; i++) {
          arr[i * 3 + 1] += delta * 0.9;
          if (arr[i * 3 + 1] > 8.0) arr[i * 3 + 1] = 0.2;
        }
        posAttr.needsUpdate = true;
      } else if (isSpirit || bossState.phase === 1 || bossState.phase === 2) {
        beamMat.color.setHex(0xe04a3b);
        beamMat.opacity = 0.2 + Math.sin(elapsed * 2.5) * 0.04;
        sanctuaryLight.color.setHex(0xe35542);
        sanctuaryLight.intensity = 5.4;
        goldMotes.visible = false;
      } else {
        beamMat.color.setHex(0xffd78a);
        beamMat.opacity = 0.16;
        sanctuaryLight.color.setHex(0xffcf7a);
        sanctuaryLight.intensity = 4.5;
        goldMotes.visible = false;
      }

      // Stage 1: Shockwave Ring Telegraph
      if (bossState.phase === 1 && bossState.shockwave.active) {
        shockwaveGroup.visible = true;
        shockwaveGroup.position.set(bossState.shockwave.x, 0, bossState.shockwave.z);
        const r = bossState.shockwave.radius;
        shockOuterRing.scale.set(r, r, 1);
        const fillScale = Math.max(0.08, r * bossState.shockwave.progress);
        shockInnerDisc.scale.set(fillScale, fillScale, 1);
        shockFillMat.opacity = 0.18 + bossState.shockwave.progress * 0.42;
      } else {
        shockwaveGroup.visible = false;
      }

      // Stage 1: 3 Flesh Anchors (revealed in Spirit Vision, or golden once sealed)
      anchorVisuals.forEach((av, idx) => {
        const sealed = bossState.sealedAnchors[idx];
        av.root.visible = bossState.phase === 1 && (isSpirit || sealed);
        if (av.root.visible) {
          av.orb.position.y = 1.1 + Math.sin(elapsed * 3.4 + idx) * 0.14;
          av.orb.rotation.y = elapsed * 2.2;
          av.talisman.visible = sealed;
          if (sealed) {
            av.orbMat.color.setHex(0xf2cb6c);
            av.orbMat.emissive.setHex(0xd49b2a);
          } else {
            av.orbMat.color.setHex(0xff3b2f);
            av.orbMat.emissive.setHex(0xff281c);
          }
        }
      });

      // Stage 2: 3 Smiling Lin Paper Effigies (true core reveals crimson shadow & threads when oil lamp approaches!)
      effigyVisuals.forEach((ev, idx) => {
        ev.root.visible = bossState.phase === 2;
        if (ev.root.visible) {
          const pos = MAHAVIRA_EFFIGY_POSITIONS[idx];
          const distToPlayer = Math.hypot(lastPlayerX - pos.x, lastPlayerZ - pos.z);
          const illuminated = lastLampLit && distToPlayer < 3.4;
          const isTrueCore = idx === bossState.trueEffigyIndex;

          ev.root.position.y = Math.sin(elapsed * 2.4 + idx * 1.3) * 0.08;
          ev.root.rotation.y = Math.sin(elapsed * 1.1 + idx) * 0.22;

          ev.redThreads.visible = isTrueCore && (illuminated || bossState.inspectedEffigies[idx]);
          ev.bloodShadow.visible = isTrueCore && (illuminated || bossState.inspectedEffigies[idx]);

          if (illuminated) {
            ev.bodyMat.emissive.setHex(isTrueCore ? 0x6b1414 : 0x3b311e);
            ev.bodyMat.emissiveIntensity = isTrueCore ? 0.85 : 0.45;
          } else {
            ev.bodyMat.emissive.setHex(0x14100d);
            ev.bodyMat.emissiveIntensity = 0.15;
          }
        }
      });
    },
    dispose: () => {
      disposables.forEach(d=>{if(!(d instanceof THREE.Texture && d.userData.shared))d.dispose()});
    },
  };
}
