import * as THREE from 'three';
import { LanternRig, ZoneBuildContext } from './types';
import { createHotspotMarker, createLantern } from './lanternRig.utils';
import { createCrossPlaneFoliageGeometry, getFoliageTexture } from './foliageTextures.utils';
import {
  createBrickWallTextures, createFlagstoneTextures, createLatticeWindowTexture,
  createRoofTileTexture, createSignboardTexture, createTalismanDecalTexture, createWoodTexture,
} from '../engine/proceduralTextures';

export interface SharedArchMaterials {
  greyBrick: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  templeRedWall: THREE.MeshStandardMaterial;
  stonePlinth: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  lacquerRedWood: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  dimWindow: THREE.MeshStandardMaterial;
  bronzeMetal: THREE.MeshStandardMaterial;
}

export function createSharedArchMaterials(
  aniso: number,
  opts?: { brickRep?: [number, number]; plasterRep?: [number, number]; roofRep?: [number, number]; redRep?: [number, number] }
): SharedArchMaterials {
  const gb = createBrickWallTextures(aniso, 'grey');
  const pl = createBrickWallTextures(aniso, 'plaster');
  const tr = createBrickWallTextures(aniso, 'templeRed');
  const rf = createRoofTileTexture(aniso);
  const rep = (set: { map: THREE.Texture; bumpMap?: THREE.Texture; normalMap?: THREE.Texture }, r?: [number, number]) => {
    if (!r) return;
    set.map.repeat.set(r[0], r[1]); set.bumpMap?.repeat.set(r[0], r[1]); set.normalMap?.repeat.set(r[0], r[1]);
  };
  rep(gb, opts?.brickRep ?? [2.5, 2.2]); rep(pl, opts?.plasterRep ?? [2, 2]);
  rep(tr, opts?.redRep ?? [3, 2]); rep(rf, opts?.roofRep ?? [4, 2]);
  const sp = createFlagstoneTextures(aniso);
  for (const t of [sp.map, sp.bumpMap, sp.roughnessMap, sp.normalMap]) t?.repeat.set(2.2, 2.2);
  const warmWin = createLatticeWindowTexture(aniso, true), dimWin = createLatticeWindowTexture(aniso, false);
  return {
    greyBrick: new THREE.MeshStandardMaterial({ map: gb.map, bumpMap: gb.bumpMap, bumpScale: 0.08, roughness: 0.88, metalness: 0.04 }),
    plasterWall: new THREE.MeshStandardMaterial({ map: pl.map, bumpMap: pl.bumpMap, bumpScale: 0.05, roughness: 0.9, metalness: 0.02 }),
    templeRedWall: new THREE.MeshStandardMaterial({ map: tr.map, bumpMap: tr.bumpMap, bumpScale: 0.07, roughness: 0.82 }),
    stonePlinth: new THREE.MeshStandardMaterial({
      map: sp.map, bumpMap: sp.bumpMap, bumpScale: 0.07, roughnessMap: sp.roughnessMap,
      color: 0x9b968d, roughness: 0.84, metalness: 0.06,
    }),
    darkWood: new THREE.MeshStandardMaterial({ map: createWoodTexture(aniso, 'dark'), roughness: 0.72, metalness: 0.08 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: createWoodTexture(aniso, 'lacquerRed'), roughness: 0.55, metalness: 0.12 }),
    roofTile: new THREE.MeshStandardMaterial({ map: rf.map, bumpMap: rf.bumpMap, bumpScale: 0.07, roughness: 0.62, metalness: 0.15 }),
    warmWindow: new THREE.MeshStandardMaterial({ map: warmWin, emissive: 0xdca04c, emissiveMap: warmWin, emissiveIntensity: 0.65, roughness: 0.55 }),
    dimWindow: new THREE.MeshStandardMaterial({ map: dimWin, emissive: 0x52646c, emissiveMap: dimWin, emissiveIntensity: 0.25, roughness: 0.65 }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x9b7942, roughness: 0.35, metalness: 0.82 }),
  };
}

export function createFlagstoneGround(
  aniso: number, w: number, d: number, repX: number, repY: number,
  wetOut: THREE.MeshStandardMaterial[], pos: [number, number, number] = [0, 0, 1]
): THREE.Mesh {
  const f = createFlagstoneTextures(aniso);
  for (const t of [f.map, f.bumpMap, f.roughnessMap, f.normalMap]) t?.repeat.set(repX, repY);
  const mat = new THREE.MeshStandardMaterial({
    map: f.map, bumpMap: f.bumpMap, bumpScale: 0.06, roughnessMap: f.roughnessMap, roughness: 0.88, metalness: 0.04,
  });
  wetOut.push(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(pos[0], pos[1], pos[2]); m.receiveShadow = true;
  m.userData.zoneGround = true;
  return m;
}

export function createForegroundPillar(mats: SharedArchMaterials, height = 5.4): THREE.Group {
  const g = new THREE.Group();
  g.userData.occluder = true;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.56), mats.stonePlinth.clone());
  base.position.y = 0.22; base.castShadow = true;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, height, 10), mats.darkWood.clone());
  col.position.y = height / 2 + 0.35; col.castShadow = true;
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.48), mats.darkWood.clone());
  bracket.position.y = height + 0.18;
  for (const part of [base, col, bracket]) { part.material.transparent = true; g.add(part); }
  return g;
}

const sharedTreeCache: Partial<Record<'cypress' | 'willow', { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }>> = {};

export function createStylizedTree(style: 'cypress' | 'willow', _mats: SharedArchMaterials): THREE.Group {
  let entry = sharedTreeCache[style];
  if (!entry) {
    const geo = createCrossPlaneFoliageGeometry(style === 'willow' ? 4.8 : 4.2, style === 'willow' ? 6.0 : 6.4);
    geo.userData.shared = true;
    const mat = new THREE.MeshStandardMaterial({
      map: getFoliageTexture(style === 'willow' ? 'willow' : 'pine'),
      alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92,
    });
    mat.userData.shared = true;
    entry = { geo, mat };
    sharedTreeCache[style] = entry;
  }
  const g = new THREE.Group();
  g.userData.skipCollider = true;
  const m = new THREE.Mesh(entry.geo, entry.mat);
  m.castShadow = true;
  g.add(m);
  return g;
}

export function createZoneKit(ctx: ZoneBuildContext, matOpts?: Parameters<typeof createSharedArchMaterials>[1]) {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const mats = createSharedArchMaterials(ctx.maxAnisotropy, matOpts);
  const markers: { g: THREE.Group; baseY: number }[] = [];

  const add = <T extends THREE.Object3D>(obj: T, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    obj.position.set(x, y, z); parent.add(obj); return obj;
  };
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group, cast = false, recv = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (cast) m.castShadow = true; if (recv) m.receiveShadow = true;
    parent.add(m); return m;
  };
  const cyl = (rt: number, rb: number, h: number, seg: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group, cast = false) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); if (cast) m.castShadow = true; parent.add(m); return m;
  };
  const addPlaque = (title: string, sub: string, style: 'goldBlack' | 'whiteFuneral' | 'crimsonTemple' | 'chalkboard', w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = group, emissive?: number) => {
    const tex = createSignboardTexture(title, sub, style, ctx.maxAnisotropy);
    const mat = new THREE.MeshStandardMaterial(emissive ? { map: tex, emissiveMap: tex, emissive, emissiveIntensity: 0.34, roughness: 0.55 } : { map: tex, roughness: 0.6 });
    return box(w, h, d, mat, x, y, z, parent);
  };
  const addSpiritTalismans = (text: string, positions: [number, number, number, number?, number?][], w = 0.45, h = 0.95, doubleSide = false) => {
    const tex = createTalismanDecalTexture(text);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1 });
    for (const [x, y, z, rz = 0, ry = 0] of positions) {
      const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), x, y, z);
      m.rotation.set(0, ry, rz); m.visible = false; spiritOnlyObjects.push(m);
    }
  };
  const addMarker = (x: number, y: number, z: number, color = 0xe0bd78) => {
    const m = add(createHotspotMarker(color), x, y, z); markers.push({ g: m, baseY: y }); return m;
  };
  const animateMarkers = (elapsed: number, speed = 1.35) => {
    for (let i = 0; i < markers.length; i++) {
      markers[i].g.rotation.y = elapsed * speed + i;
      markers[i].g.position.y = markers[i].baseY + Math.sin(elapsed * 2.1 + i) * 0.08;
    }
  };
  const addForegroundPillars = (xs: number[], height = 5.2, z = 5.2, yFn?: (x: number) => number) => {
    for (const x of xs) add(createForegroundPillar(mats, height), x, yFn ? yFn(x) : 0, z);
  };
  const addTrees = (specs: ['cypress' | 'willow', number, number, number, number?, number?][]) => {
    for (const [kind, x, y, z, scale = 1, ry = 0] of specs) {
      const t = add(createStylizedTree(kind, mats), x, y, z);
      if (scale !== 1) t.scale.setScalar(scale); if (ry) t.rotation.y = ry;
    }
  };
  const addLantern = (style: 'warmRed' | 'paleWhite' | 'templeGold', light: boolean, phase: number, x: number, y: number, z: number, parent: THREE.Object3D = group, scale = 1) => {
    const l = createLantern(style, light, phase);
    l.group.position.set(x, y, z); if (scale !== 1) l.group.scale.setScalar(scale);
    parent.add(l.group); lanterns.push(l.rig); return l;
  };
  return { group, wetMaterials, spiritOnlyObjects, lanterns, mats, add, box, cyl, addPlaque, addSpiritTalismans, addMarker, animateMarkers, addForegroundPillars, addTrees, addLantern };
}
