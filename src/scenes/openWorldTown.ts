import * as THREE from 'three';
import {
  OPEN_WORLD_BOUNDS, OUTDOOR_ZONE_LIST, ZONE_WORLD_ANCHORS,
  getOpenWorldTerrainHeight, isOpenWorldWaterBlocked, OutdoorZoneId,
} from '../data/openWorld.data';
import { createSharedArchMaterials, disposeZoneGroup } from './archBuilders';
import { createFlagstoneTextures, createCanalWaterTextures } from '../engine/proceduralTextures';
import { buildArchwayZone } from './zoneArchway';
import { buildStreetZone } from './zoneStreet';
import { buildLinHouseZone } from './zoneLinHouse';
import { buildPaperShopZone } from './zonePaperShop';
import { buildSchoolZone } from './zoneSchool';
import { buildMysteryHouseZone } from './zoneMysteryHouse';
import { buildPierZone } from './zonePier';
import { buildGraveyardZone } from './zoneGraveyard';
import { buildTempleZone } from './zoneTemple';
import { buildOpenWorldEnclosure, EnvTextureSlot } from './openWorld.enclosure';
import { buildDecorativeTownBuildings, buildLeisureStreetProps } from './openWorld.buildings';
import { buildStreetProps } from './StreetPropsBuilder';
import { getGroundAoTexture } from './foliageTextures.utils';
import { CollisionRegistry } from '../engine/CollisionRegistry';
import type { LanternRig, NpcBillboardRig, ZoneBuildContext, ZoneSceneResult } from './types';
import type { ColliderBox } from '../engine/PlayerPhysics';

export type { EnvTextureSlot };

export interface OpenWorldResult extends ZoneSceneResult {
  colliders: ColliderBox[];
  wallOccluders: THREE.Object3D[];
  isWaterBlocked: (x: number, z: number) => boolean;
  setIronGateOpen: (open: boolean, dt: number) => void;
  setEnvTexture: (slot: EnvTextureSlot, url: string) => void;
}

const OUTDOOR_BUILDERS: Record<OutdoorZoneId, (ctx: ZoneBuildContext) => ZoneSceneResult> = {
  zone_9_archway: buildArchwayZone, zone_1_street: buildStreetZone, zone_5_lin_house: buildLinHouseZone,
  zone_6_paper_shop: buildPaperShopZone, zone_3_school: buildSchoolZone, zone_4_mystery_house: buildMysteryHouseZone,
  zone_7_pier: buildPierZone, zone_8_graveyard: buildGraveyardZone, zone_2_temple: buildTempleZone,
};

function createDriftingMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    grd.addColorStop(0, 'rgba(135,165,178,0.28)');
    grd.addColorStop(0.55, 'rgba(95,126,142,0.14)');
    grd.addColorStop(1, 'rgba(40,62,74,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  return tex;
}

/**
 * Compact 116m × 88m enclosed dark Jiangnan open-world town:
 * - Zero outdoor PointLights (only 1 directional shadow light + player handheld oil lamp)
 * - Wet weathered blue-slate flagstones & narrow 6.5–8.5m alleys (zero empty mud plazas)
 * - Batched InstancedMesh props, drifting low ground mist, grounded 1.85m NPCs & auto-Box3 colliders
 */
export function buildOpenWorldTown(ctx: ZoneBuildContext): OpenWorldResult {
  const group = new THREE.Group();
  const mats = createSharedArchMaterials(ctx.maxAnisotropy);
  const wetMaterials: THREE.MeshStandardMaterial[] = [mats.stonePlinth, mats.greyBrick];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const npcBillboards: NpcBillboardRig[] = [];
  const registry = new CollisionRegistry();
  const subZones: ZoneSceneResult[] = [];

  // 1. Compact 360° SkyDome, Dark Horizon Scrolls, Tall Horse-Head Perimeter Walls
  const enclosure = buildOpenWorldEnclosure(mats, registry, ctx.maxAnisotropy);
  group.add(enclosure.group);

  // 2. Dark Wet Weathered Blue-Slate Flagstone Terrain + Narrow Stone-Paved Alleys (ZERO mud plaza!)
  const baseTex = createFlagstoneTextures(ctx.maxAnisotropy);
  baseTex.map.repeat.set(36, 28); baseTex.normalMap?.repeat.set(36, 28); baseTex.roughnessMap?.repeat.set(36, 28);
  const townGroundMat = new THREE.MeshStandardMaterial({
    map: baseTex.map, normalMap: baseTex.normalMap, normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: baseTex.roughnessMap, color: 0x3b4449, roughness: 0.74, metalness: 0.06,
  });
  wetMaterials.push(townGroundMat);
  const townGround = new THREE.Mesh(new THREE.PlaneGeometry(124, 96), townGroundMat);
  townGround.rotation.x = -Math.PI / 2; townGround.position.set(0, -0.02, -2); townGround.receiveShadow = true;
  group.add(townGround);

  const aveTex = createFlagstoneTextures(ctx.maxAnisotropy);
  aveTex.map.repeat.set(24, 5); aveTex.normalMap?.repeat.set(24, 5); aveTex.roughnessMap?.repeat.set(24, 5);
  const avenueMat = new THREE.MeshStandardMaterial({
    map: aveTex.map, normalMap: aveTex.normalMap, normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: aveTex.roughnessMap, color: 0x525b60, roughness: 0.68, metalness: 0.08,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  wetMaterials.push(avenueMat);
  const addRoad = (x: number, z: number, w: number, d: number, rotY = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), avenueMat);
    m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, 0.008, z); m.receiveShadow = true; group.add(m);
  };
  // Tight 6.5–8m enclosed corridors: Main St, South St, Central Alley, West Alley, Temple Approach
  addRoad(-4, 7.6, 74, 7.4); addRoad(-6, 28.0, 82, 7.2);
  addRoad(0, 18.0, 6.2, 22); addRoad(-36, 12.0, 6.6, 36); addRoad(24, -1.5, 8.2, 16);

  // 3. Dark Qingwu Canal + Compact Stone Arch Bridge (x=27, z=28) + East Wooden Footbridge (x=41, z=14)
  const waterTex = createCanalWaterTextures(ctx.maxAnisotropy);
  const canalMat = new THREE.MeshStandardMaterial({
    map: waterTex.map, normalMap: waterTex.normalMap, color: 0x162930,
    roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.94,
  });
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 34), canalMat);
  canal.rotation.x = -Math.PI / 2; canal.position.set(27, -0.16, 28);
  const pierWater = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), canalMat);
  pierWater.rotation.x = -Math.PI / 2; pierWater.position.set(38, -0.16, 39);
  group.add(canal, pierWater);

  const bridgeGroup = new THREE.Group();
  for (let i = -5; i <= 5; i++) {
    const bx = 27 + i * 0.96, by = getOpenWorldTerrainHeight(bx, 28);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 5.4), mats.stonePlinth);
    slab.position.set(bx, by - 0.12, 28); slab.receiveShadow = true; slab.castShadow = true;
    bridgeGroup.add(slab);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.74, 0.24), mats.greyBrick);
      rail.position.set(bx, by + 0.35, 28 + side * 2.65); bridgeGroup.add(rail);
    }
  }
  group.add(bridgeGroup);
  registry.registerExplicitBox({ minX: 22.0, maxX: 32.0, minZ: 24.9, maxZ: 25.6, maxY: 2.2, label: '石拱桥北栏' });
  registry.registerExplicitBox({ minX: 22.0, maxX: 32.0, minZ: 30.4, maxZ: 31.1, maxY: 2.2, label: '石拱桥南栏' });

  for (let i = -3; i <= 3; i++) {
    const bx = 41 + i * 1.05, by = getOpenWorldTerrainHeight(bx, 14);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.2, 4.4), mats.darkWood);
    plank.position.set(bx, by - 0.08, 14); plank.receiveShadow = true; group.add(plank);
  }

  // 4. Temple High Plateau (x=24, z=-30) & 12 Carved Stone Stairs (z = -8.2 -> -17.6)
  const plateauTex = createFlagstoneTextures(ctx.maxAnisotropy);
  plateauTex.map.repeat.set(20, 14); plateauTex.normalMap?.repeat.set(20, 14); plateauTex.roughnessMap?.repeat.set(20, 14);
  const plateauTopMat = new THREE.MeshStandardMaterial({
    map: plateauTex.map, normalMap: plateauTex.normalMap, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: plateauTex.roughnessMap, color: 0x485055, roughness: 0.78, metalness: 0.05,
  });
  wetMaterials.push(plateauTopMat);
  const plateauWall = new THREE.Mesh(new THREE.BoxGeometry(44, 1.92, 30), mats.greyBrick);
  plateauWall.position.set(25, 0.96, -32); plateauWall.receiveShadow = true;
  const plateauCap = new THREE.Mesh(new THREE.PlaneGeometry(44.2, 30.2), plateauTopMat);
  plateauCap.rotation.x = -Math.PI / 2; plateauCap.position.set(25, 1.95, -32); plateauCap.receiveShadow = true;
  group.add(plateauWall, plateauCap);

  for (let s = 0; s < 12; s++) {
    const t = s / 11;
    const step = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.18, 0.92), mats.stonePlinth);
    step.position.set(24, (s + 0.5) * (1.96 / 12), -8.2 - t * 9.4); step.receiveShadow = true; step.castShadow = true;
    group.add(step);
  }
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.3, 10.2), mats.greyBrick);
    curb.position.set(24 + side * 4.5, 1.15, -13.0); curb.castShadow = true; curb.receiveShadow = true;
    group.add(curb);
    registry.registerSolidCollider(curb, 0.08, '庙阶护栏', { addOccluder: false, ignoreRoofEaves: false });
  }
  registry.registerExplicitBox({ minX: 4.0, maxX: 19.2, minZ: -17.6, maxZ: -16.2, maxY: 2.8, label: '庙台西石壁' });
  registry.registerExplicitBox({ minX: 28.8, maxX: 47.0, minZ: -17.6, maxZ: -16.2, maxY: 2.8, label: '庙台东石壁' });

  // 5. Mount 9 Outdoor Zones, STRIP ALL PointLights for 60fps, & Ground ALL Zone NPC Billboards!
  const _wp = new THREE.Vector3();
  for (const anchor of OUTDOOR_ZONE_LIST) {
    const built = OUTDOOR_BUILDERS[anchor.id](ctx);
    subZones.push(built);
    built.group.position.set(anchor.ox, anchor.oy, anchor.oz);

    const lightsToRemove: THREE.Object3D[] = [];
    built.group.traverse((obj) => {
      if (obj instanceof THREE.PointLight) lightsToRemove.push(obj);
      if (obj.userData.zoneGround) {
        if (anchor.id === 'zone_2_temple') obj.position.y = 0.03;
        else obj.visible = false;
      }
    });
    for (const pt of lightsToRemove) pt.parent?.remove(pt);
    for (const l of built.lanterns) l.light = undefined;

    group.add(built.group);
    built.group.updateMatrixWorld(true);
    for (const nb of built.npcBillboards) {
      nb.sprite.getWorldPosition(_wp);
      const gy = getOpenWorldTerrainHeight(_wp.x, _wp.z);
      nb.sprite.scale.set(1.2, 1.85, 1);
      nb.sprite.position.y = gy - anchor.oy + 0.925;
    }

    wetMaterials.push(...built.wetMaterials);
    spiritOnlyObjects.push(...built.spiritOnlyObjects);
    lanterns.push(...built.lanterns);
    npcBillboards.push(...built.npcBillboards);
    registry.registerMountedZoneColliders(built.group, anchor.id, group);
  }

  // 6. Hinged School-to-Mystery-House Iron Gate at (-36, 0, -19)
  const gatePivot = new THREE.Group();
  gatePivot.position.set(-38.2, 0, -19);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x32251f, roughness: 0.72, metalness: 0.65 });
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.9, 0.16), ironMat);
  gateFrame.position.set(2.2, 1.45, 0); gatePivot.add(gateFrame); group.add(gatePivot);
  for (const [wx, ww] of [[-48.5, 20.4], [-23.5, 20.6]] as const) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 3.4, 0.65), mats.greyBrick);
    wall.position.set(wx, 1.7, -19); wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
    registry.registerSolidCollider(wall, 0.08, '学校北围墙', { addOccluder: true, occluderParent: group });
  }
  registry.registerExplicitBox({ minX: -38.4, maxX: -33.6, minZ: -19.5, maxZ: -18.5, maxY: 3.1, label: '封锁铁门', dynamicGate: 'school_iron_gate' });

  // 7. Dense Shoulder-to-Shoulder 2-Story Houses, 6 Leisure Spots & Batched Instanced Street Props
  const buildCtx = { group, mats, maxAnisotropy: ctx.maxAnisotropy, lanternsOut: lanterns, registry };
  buildDecorativeTownBuildings(buildCtx);
  buildLeisureStreetProps(buildCtx);
  const streetProps = buildStreetProps({ group, mats, registry, lanternsOut: lanterns, getTerrainHeight: getOpenWorldTerrainHeight });

  // 8. Low-Lying Drifting Ground Mist Ribbons hovering over dark wet flagstones
  const mistTex = createDriftingMistTexture();
  const mistMat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.NormalBlending });
  const mistGeo = new THREE.PlaneGeometry(18, 12);
  const mistSpecs: [number, number, number, number][] = [
    [-22, 8, 0.26, 0.4], [2, 8, 0.3, 1.7], [0, 20, 0.24, 2.9],
    [-16, 28, 0.28, 4.1], [14, 28, 0.26, 5.2], [24, -12, 0.32, 0.9],
  ];
  const mistMeshes = mistSpecs.map(([mx, mz, my, ph]) => {
    const m = new THREE.Mesh(mistGeo, mistMat);
    m.rotation.x = -Math.PI / 2; m.position.set(mx, getOpenWorldTerrainHeight(mx, mz) + my, mz);
    m.userData.skipCollider = true; group.add(m);
    return { mesh: m, bx: mx, bz: mz, ph };
  });
  void getGroundAoTexture;

  let gateAngle = 0;
  return {
    group, bounds: OPEN_WORLD_BOUNDS, colliders: registry.colliders, wallOccluders: registry.wallOccluders,
    getGroundHeight: getOpenWorldTerrainHeight, isWaterBlocked: isOpenWorldWaterBlocked,
    wetMaterials, spiritOnlyObjects, lanterns, npcBillboards,
    setIronGateOpen(open, dt) { gateAngle = THREE.MathUtils.damp(gateAngle, open ? -Math.PI * 0.58 : 0, 5.5, dt); gatePivot.rotation.y = gateAngle; },
    setEnvTexture(slot, url) { enclosure.setEnvTexture(slot, url); },
    update(elapsed, delta, isSpirit, isRain, templeStage) {
      waterTex.map.offset.y = (elapsed * 0.08) % 1;
      enclosure.update(delta, isRain, isSpirit, false);
      streetProps.update(isRain, elapsed);
      mistMat.opacity = isSpirit ? 0.5 : isRain ? 0.44 : 0.34;
      mistMat.color.setHex(isSpirit ? 0x6e2428 : isRain ? 0x7ea2b5 : 0xaeb8ba);
      for (const mm of mistMeshes) {
        mm.mesh.position.x = mm.bx + Math.sin(elapsed * 0.24 + mm.ph) * 2.8;
        mm.mesh.position.z = mm.bz + Math.cos(elapsed * 0.19 + mm.ph) * 1.4;
      }
      for (const z of subZones) z.update?.(elapsed, delta, isSpirit, isRain, templeStage);
    },
    dispose() {
      enclosure.dispose(); streetProps.dispose();
      mistGeo.dispose(); mistMat.dispose(); mistTex.dispose();
      baseTex.map.dispose(); baseTex.normalMap?.dispose(); baseTex.roughnessMap?.dispose();
      aveTex.map.dispose(); aveTex.normalMap?.dispose(); aveTex.roughnessMap?.dispose();
      plateauTex.map.dispose(); plateauTex.normalMap?.dispose(); plateauTex.roughnessMap?.dispose();
      waterTex.map.dispose(); waterTex.normalMap?.dispose();
      for (const z of subZones) z.dispose();
      disposeZoneGroup(group);
    },
  };
}

export { ZONE_WORLD_ANCHORS };
