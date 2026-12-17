import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult } from './types';
import { createFlagstoneTextures, createSignboardTexture } from '../engine/proceduralTextures';
import { createZoneKit, disposeZoneGroup } from './archBuilders';

export interface MahaviraBossVisualState {
  phase: 0 | 1 | 2 | 3 | 4;
  sealedAnchors: boolean[];
  trueEffigyIndex: number;
  inspectedEffigies: boolean[];
  shockwave: { active: boolean; x: number; z: number; progress: number; radius: number };
}

export const MAHAVIRA_ANCHOR_POSITIONS = [
  { x: -5.2, z: 1.6, label: '左殿血肉锚点' },
  { x: 0.0, z: 3.1, label: '中庭血肉锚点' },
  { x: 5.2, z: 1.6, label: '右殿血肉锚点' },
];
export const MAHAVIRA_EFFIGY_POSITIONS = [
  { x: -5.4, z: 1.4, label: '西侧笑脸纸替' },
  { x: 0.0, z: 3.6, label: '中庭笑脸纸替' },
  { x: 5.4, z: 1.4, label: '东侧笑脸纸替' },
];

export interface MahaviraZoneResult extends ZoneSceneResult {
  syncBossVisuals: (boss: MahaviraBossVisualState, playerX: number, playerZ: number, lampLit: boolean) => void;
}

export function buildMahaviraHallZone(ctx: ZoneBuildContext): MahaviraZoneResult {
  const k = createZoneKit(ctx, { redRep: [6, 2] });
  const fl = createFlagstoneTextures(ctx.maxAnisotropy);
  for (const t of [fl.map, fl.bumpMap, fl.roughnessMap]) t?.repeat.set(10, 8);
  const floorMat = new THREE.MeshStandardMaterial({ map: fl.map, bumpMap: fl.bumpMap, bumpScale: 0.06, roughnessMap: fl.roughnessMap, color: 0x4a3d36, roughness: 0.45, metalness: 0.16 });
  k.wetMaterials.push(floorMat);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.88, emissive: 0x382208, emissiveIntensity: 0.25 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd2c4b4, roughness: 0.62, metalness: 0.12, emissive: 0x2b0a0a, emissiveIntensity: 0.35 });
  const fleshMat = new THREE.MeshStandardMaterial({ color: 0x7b181c, roughness: 0.42, metalness: 0.12, emissive: 0x5c0c10, emissiveIntensity: 0.75 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x74231e, roughness: 0.86 });
  const bannerMatA = new THREE.MeshStandardMaterial({ map: createSignboardTexture('南无', '极乐净土', 'goldBlack', ctx.maxAnisotropy), roughness: 0.75, side: THREE.DoubleSide });
  const bannerMatB = new THREE.MeshStandardMaterial({ map: createSignboardTexture('破执', '明灯照迷', 'crimsonTemple', ctx.maxAnisotropy), roughness: 0.75, side: THREE.DoubleSide });

  // 1. Hall structure, ceiling beams & grand plaque
  k.box(24, 0.4, 18, floorMat, 0, -0.2, 0.5, k.group, false, true);
  k.box(24, 10.5, 0.8, k.mats.templeRedWall, 0, 5.2, -7.8, k.group, false, true);
  for (const wx of [-11.4, 11.4]) k.box(0.8, 10.5, 18, k.mats.templeRedWall, wx, 5.2, 0.5);
  for (let bz = -6.5; bz <= 5.5; bz += 3) k.box(23, 0.48, 0.55, k.mats.darkWood, 0, 8.2, bz);
  k.addPlaque('大雄宝殿', '万念归空 · 极乐莲台', 'crimsonTemple', 4.8, 1.35, 0.22, 0, 7.1, -6.9);

  // 2. Towering vermilion hall pillars
  for (const [px, pz] of [[-7.8, -5.2], [7.8, -5.2], [-8.2, 0.6], [8.2, 0.6], [-7.4, 6.1], [7.4, 6.1]]) {
    const col = k.add(new THREE.Group(), px, 0, pz);
    k.cyl(0.68, 0.78, 0.55, 14, k.mats.stonePlinth, 0, 0.275, 0, col);
    k.cyl(0.46, 0.5, 8.2, 14, k.mats.lacquerRedWood, 0, 4.3, 0, col, !ctx.isSoftwareGl);
    k.cyl(0.54, 0.54, 0.24, 14, goldMat, 0, 7.4, 0, col);
  }

  // 3. Sutra banners, lanterns, abnormal indoor cushions & volumetric light
  const banners = [-5.6, -3.5, 3.5, 5.6].map((bx, i) => ({
    mesh: k.add(new THREE.Mesh(new THREE.PlaneGeometry(0.72, 3.6), i % 2 === 0 ? bannerMatA : bannerMatB), bx, 5.4, -4.6 + (i % 2) * 1.6),
    phase: i * 1.4,
  }));
  [-5.8, 5.8].forEach((lx, i) => k.addLantern('templeGold', !ctx.isSoftwareGl && i === 0, i * 1.9, lx, 5.1, -2.4));

  const veinMat = new THREE.MeshStandardMaterial({ color: 0xa8181c, emissive: 0xd82820, emissiveIntensity: 1.4, roughness: 0.4 });
  for (const cx of [-2.6, 0, 2.6]) {
    k.cyl(0.62, 0.72, 0.22, 16, cushionMat, cx, 0.11, -0.4);
    const v = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.04, 6, 20), veinMat), cx, 0.04, -0.4);
    v.rotation.x = Math.PI / 2;
    k.spiritOnlyObjects.push(v);
  }

  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd78a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  k.add(new THREE.Mesh(new THREE.ConeGeometry(4.4, 9.8, 20, 1, true), beamMat), 0, 4.8, -4.6);
  const sanctuaryLight = k.add(new THREE.SpotLight(0xffcf7a, 4.8, 22, Math.PI / 4, 0.55, 1.3), 0, 8.8, -2.8);
  sanctuaryLight.target.position.set(0, 1.2, -5.2);
  k.group.add(sanctuaryLight.target);

  // 4. Lotus pedestal, splitting Golden Buddha & Stage 3 千手肉佛
  const altar = k.add(new THREE.Group(), 0, 0, -5.3);
  k.box(8.6, 0.55, 4.2, k.mats.stonePlinth, 0, 0.275, 0, altar);
  k.cyl(2.65, 2.2, 0.85, 16, goldMat, 0, 0.95, 0, altar);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = k.add(new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 5), goldMat), Math.cos(a) * 2.35, 1.08, Math.sin(a) * 1.45, altar);
    pet.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.42);
  }
  k.box(4.4, 1.05, 0.9, k.mats.darkWood, 0, 0.525, 2.95, altar);
  k.cyl(0.36, 0.28, 0.46, 12, goldMat, 0, 1.28, 2.95, altar);

  const buildShellHalf = (s: -1 | 1) => {
    const g = k.add(new THREE.Group(), 0, 0, 0, altar);
    k.box(1.45, 2.6, 1.5, goldMat, s * 0.72, 2.75, 0.1, g);
    k.add(new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 10), goldMat), s * 1.32, 3.55, 0.05, g);
    k.box(1.55, 0.72, 1.45, goldMat, s * 1.05, 1.68, 0.38, g);
    k.box(0.68, 1.25, 1.05, goldMat, s * 0.34, 4.65, 0.12, g);
    return g;
  };
  const shellL = buildShellHalf(-1), shellR = buildShellHalf(1);

  const core = k.add(new THREE.Group(), 0, 0, 0, altar);
  for (let t = 0; t < 4; t++) {
    const tw = 1.35 - t * 0.22;
    k.cyl(tw * 0.72, tw, 0.85, 8, boneMat, 0, 1.85 + t * 0.88, 0, core);
    k.add(new THREE.Mesh(new THREE.ConeGeometry(tw * 1.28, 0.34, 8), fleshMat), 0, 2.32 + t * 0.88, 0, core);
  }
  const coreHeart = k.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0xff5a42, emissive: 0xff2b1e, emissiveIntensity: 2.2, roughness: 0.2 })), 0, 3.05, 0.65, core);
  const bossArms = Array.from({ length: 16 }, (_, i) => {
    const side = i < 8 ? -1 : 1, idx = i % 8, angle = side * (0.28 + idx * 0.24);
    const pivot = k.add(new THREE.Group(), side * 0.45, 3.25, -0.35, core);
    const arm = k.cyl(0.11, 0.14, 1.9, 6, boneMat, side * 0.95, 0.55, 0, pivot);
    arm.rotation.z = -angle;
    k.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), goldMat), side * 1.75, 1.0 + (idx - 3.5) * 0.22, 0.12, pivot);
    return pivot;
  });

  // 5. Phase 1 shockwave + 3 Flesh Anchors
  const shockFillMat = new THREE.MeshBasicMaterial({ color: 0xc91a16, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const shockG = k.add(new THREE.Group());
  shockG.visible = false;
  const shockOuter = k.add(new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xff2a24, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })), 0, 0.06, 0, shockG);
  const shockInner = k.add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), shockFillMat), 0, 0.05, 0, shockG);
  shockOuter.rotation.x = shockInner.rotation.x = -Math.PI / 2;

  const talMat = new THREE.MeshStandardMaterial({ color: 0xf4cf6a, emissive: 0xd99b2a, emissiveIntensity: 0.9, side: THREE.DoubleSide });
  const anchors = MAHAVIRA_ANCHOR_POSITIONS.map((p) => {
    const root = k.add(new THREE.Group(), p.x, 0, p.z); root.visible = false;
    k.add(new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 7), fleshMat), 0, 0.36, 0, root);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0xff3b2f, emissive: 0xff281c, emissiveIntensity: 1.8, roughness: 0.25 });
    const orb = k.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), orbMat), 0, 1.12, 0, root);
    const tal = k.add(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.76), talMat), 0, 0.95, 0.35, root);
    tal.visible = false;
    return { root, orb, orbMat, tal };
  });

  // 6. Phase 2 Paper Effigies + Phase 4 Golden Purification Motes
  const bloodShMat = new THREE.MeshBasicMaterial({ color: 0xb8181c, transparent: true, opacity: 0.72, depthWrite: false });
  const redThreadMat = new THREE.MeshBasicMaterial({ color: 0xff2f28, wireframe: true });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xc92a2a });
  const effigies = MAHAVIRA_EFFIGY_POSITIONS.map((p) => {
    const root = k.add(new THREE.Group(), p.x, 0, p.z); root.visible = false;
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xede5d3, roughness: 0.72, emissive: 0x1a1510, emissiveIntensity: 0.2 });
    k.add(new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.35, 8), bodyMat), 0, 0.68, 0, root);
    k.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bodyMat), 0, 1.52, 0, root);
    for (const bx of [-0.1, 0.1]) k.add(new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), blushMat), bx, 1.5, 0.23, root);
    const redThreads = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.65, 8, 3, true), redThreadMat), 0, 0.9, 0, root);
    const bloodShadow = k.add(new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), bloodShMat), 0, 0.04, -0.55, root);
    bloodShadow.rotation.x = -Math.PI / 2;
    redThreads.visible = bloodShadow.visible = false;
    return { root, redThreads, bloodShadow, bodyMat };
  });

  const goldPos = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) { goldPos[i * 3] = (Math.random() - 0.5) * 18; goldPos[i * 3 + 1] = Math.random() * 7.5; goldPos[i * 3 + 2] = (Math.random() - 0.5) * 12; }
  const goldGeo = new THREE.BufferGeometry(); goldGeo.setAttribute('position', new THREE.BufferAttribute(goldPos, 3));
  const goldMotes = k.add(new THREE.Points(goldGeo, new THREE.PointsMaterial({ color: 0xffdf82, size: 0.15, transparent: true, opacity: 0.85, depthWrite: false })));
  goldMotes.visible = false;

  let boss: MahaviraBossVisualState = { phase: 0, sealedAnchors: [false, false, false], trueEffigyIndex: 1, inspectedEffigies: [false, false, false], shockwave: { active: false, x: 0, z: 2, progress: 0, radius: 2.3 } };
  let px = 0, pz = 4.8, lampLit = true;

  return {
    group: k.group, bounds: { minX: -9.6, maxX: 9.6, minZ: -1.4, maxZ: 6.4 }, getGroundHeight: () => 0,
    wetMaterials: k.wetMaterials, spiritOnlyObjects: k.spiritOnlyObjects, lanterns: k.lanterns, npcBillboards: [],
    syncBossVisuals: (b, x, z, lit) => { boss = b; px = x; pz = z; lampLit = lit; },
    update: (elapsed, delta, isSpirit) => {
      banners.forEach((b) => { b.mesh.rotation.z = Math.sin(elapsed * 1.45 + b.phase) * (boss.phase > 0 ? 0.14 : 0.05); });
      const open = (isSpirit || boss.phase >= 1) && boss.phase !== 4;
      shellL.position.x = THREE.MathUtils.damp(shellL.position.x, open ? -2.05 : 0, 4.2, delta);
      shellR.position.x = THREE.MathUtils.damp(shellR.position.x, open ? 2.05 : 0, 4.2, delta);
      core.visible = open || boss.phase === 3;
      if (core.visible) {
        coreHeart.rotation.y = elapsed * 1.8;
        coreHeart.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.12);
        bossArms.forEach((p, i) => { p.rotation.z = Math.sin(elapsed * (boss.phase >= 1 ? 2.8 : 1.5) + i * 0.7) * 0.16; });
      }
      if (boss.phase === 4) {
        beamMat.color.setHex(0xffe69c); beamMat.opacity = 0.34; sanctuaryLight.color.setHex(0xffe296); sanctuaryLight.intensity = 7.2; goldMotes.visible = true;
        const attr = goldGeo.getAttribute('position') as THREE.BufferAttribute, arr = attr.array as Float32Array;
        for (let i = 0; i < 120; i++) arr[i * 3 + 1] = arr[i * 3 + 1] + delta * 0.9 > 8 ? 0.2 : arr[i * 3 + 1] + delta * 0.9;
        attr.needsUpdate = true;
      } else {
        const red = isSpirit || boss.phase === 1 || boss.phase === 2;
        beamMat.color.setHex(red ? 0xe04a3b : 0xffd78a); beamMat.opacity = red ? 0.2 + Math.sin(elapsed * 2.5) * 0.04 : 0.16;
        sanctuaryLight.color.setHex(red ? 0xe35542 : 0xffcf7a); sanctuaryLight.intensity = red ? 5.4 : 4.5; goldMotes.visible = false;
      }
      shockG.visible = boss.phase === 1 && boss.shockwave.active;
      if (shockG.visible) {
        const { x, z, radius: r, progress } = boss.shockwave;
        shockG.position.set(x, 0, z); shockOuter.scale.set(r, r, 1);
        const fs = Math.max(0.08, r * progress); shockInner.scale.set(fs, fs, 1); shockFillMat.opacity = 0.18 + progress * 0.42;
      }
      anchors.forEach((a, i) => {
        const s = boss.sealedAnchors[i];
        a.root.visible = boss.phase === 1 && (isSpirit || s);
        if (!a.root.visible) return;
        a.orb.position.y = 1.1 + Math.sin(elapsed * 3.4 + i) * 0.14; a.orb.rotation.y = elapsed * 2.2; a.tal.visible = s;
        a.orbMat.color.setHex(s ? 0xf2cb6c : 0xff3b2f); a.orbMat.emissive.setHex(s ? 0xd49b2a : 0xff281c);
      });
      effigies.forEach((e, i) => {
        e.root.visible = boss.phase === 2;
        if (!e.root.visible) return;
        const p = MAHAVIRA_EFFIGY_POSITIONS[i], lit = lampLit && Math.hypot(px - p.x, pz - p.z) < 3.4, isTrue = i === boss.trueEffigyIndex;
        e.root.position.y = Math.sin(elapsed * 2.4 + i * 1.3) * 0.08; e.root.rotation.y = Math.sin(elapsed * 1.1 + i) * 0.22;
        e.redThreads.visible = e.bloodShadow.visible = isTrue && (lit || boss.inspectedEffigies[i]);
        e.bodyMat.emissive.setHex(lit ? (isTrue ? 0x6b1414 : 0x3b311e) : 0x14100d);
        e.bodyMat.emissiveIntensity = lit ? (isTrue ? 0.85 : 0.45) : 0.15;
      });
    },
    dispose: () => disposeZoneGroup(k.group, [goldGeo]),
  };
}
