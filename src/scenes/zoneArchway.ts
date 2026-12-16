import {gateCarvings,tiledRoof} from './craft';
import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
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
  createMeritStele,
  createStylizedTree,
} from './archBuilders';

/**
 * ⑨ 入镇牌坊（西南入口 · 序章起点）
 * - Flagstone mountain road ascending slightly from west
 * - Monumental 3-bay timber & stone memorial archway (极乐灵佛牌坊)
 * - Republic road merit stele (过去烟火)
 * - Flickering broken modern "网红打卡牌"
 * - Dense swirling mist wall on western edge blocking return
 */
export function buildArchwayZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(15, 5);
  flagstoneTex.bumpMap?.repeat.set(15, 5);
  flagstoneTex.roughnessMap?.repeat.set(15, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(4, 2);
  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({ map: greyBrickTex.map, roughness: 0.88 }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0xc2b9a8, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x6b241d, roughness: 0.85 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x29282b, roughness: 0.85 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.55 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.6, metalness: 0.14 }),
    warmWindow: new THREE.MeshStandardMaterial({ color: 0xdca04c }),
    dimWindow: new THREE.MeshStandardMaterial({ color: 0x52646c }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x9b7942, roughness: 0.35, metalness: 0.8 }),
  };

  const roadMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.08,
  });
  wetMaterials.push(roadMat);

  // Flagstone road & surrounding earthy hills
  const road = new THREE.Mesh(new THREE.PlaneGeometry(58, 18), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 1.0);
  road.receiveShadow = true;
  group.add(road);

  // Frame the gateway at different depths, keeping the playable path clear.
  for(const [x,z,scale] of [[-6.6,-4.8,1.22],[7.35,-4.77,1.35],[-9.54,-6.37,.98],[9.8,-5.69,1.04]]){
    const grove=createStylizedTree(Math.abs(x)<8?'willow':'cypress',mats);
    grove.position.set(x,0,z);
    grove.rotation.y=x*.56;
    grove.scale.setScalar(scale);
    group.add(grove);
  }

  // A low, receding tiled boundary links the entrance to the trees.
  for (const side of [-1,1]) {
    const wall = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.BoxGeometry(9.25, 1.32, .46), mats.greyBrick);
    stone.position.y = .65;
    stone.receiveShadow = true;
    const coping = tiledRoof(9.46, .93, .28);
    coping.position.y = 1.37;
    wall.add(stone, coping);
    wall.position.set(side * 8.21, 0, -4.92);
    wall.rotation.y = side * .448;
    group.add(wall);
  }

  // ====== Grand 3-Bay Stone & Timber Memorial Archway (入镇牌坊) ======
  const archway = new THREE.Group();
  archway.position.set(0, 0, -2.8);

  // Four main stone-footed lacquer pillars
  [-3.8, -1.7, 1.7, 3.8].forEach((px, idx) => {
    const isInner = idx === 1 || idx === 2;
    const h = isInner ? 6.2 : 4.8;
    const drum = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.95), mats.stonePlinth);
    drum.position.set(px, 0.475, 0);
    drum.castShadow = true;
    archway.add(drum);

    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.23, h, 10),
      mats.lacquerRedWood
    );
    col.position.set(px, h / 2 + 0.8, 0);
    col.castShadow = true;
    archway.add(col);
  });

  // Crossbeams & sweeping tiled eaves
  const centerBeam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.42, 0.48), mats.darkWood);
  centerBeam.position.set(0, 5.2, 0);
  archway.add(centerBeam);

  const centerRoof = tiledRoof(5.2,2.2,.87);
  centerRoof.position.set(0, 6.75, 0);
  centerRoof.castShadow = true;
  archway.add(centerRoof);

  [-2.75, 2.75].forEach((sx) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 0.42), mats.darkWood);
    sideBeam.position.set(sx, 4.15, 0);
    archway.add(sideBeam);

    const sideRoof = tiledRoof(2.98,1.75,.66);
    sideRoof.position.set(sx, 5.3, 0);
    sideRoof.castShadow = true;
    archway.add(sideRoof);
  });

  // Plaque: 极乐灵佛
  const plaqueTex = createSignboardTexture(
    '极乐灵佛',
    '百年古镇 · 许愿胜境',
    'crimsonTemple',
    ctx.maxAnisotropy
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.05, 0.16),
    new THREE.MeshStandardMaterial({ map: plaqueTex, emissiveMap: plaqueTex, emissive: 0xffc693, emissiveIntensity: .34, roughness: 0.55 })
  );
  plaque.position.set(0, 5.85, 0.28);
  archway.add(plaque);

  // Hanging red lanterns on archway
  [-1.7, 1.7].forEach((lx, idx) => {
    const { group: lGroup, rig } = createLantern('warmRed', true, idx * 1.5);
    lGroup.position.set(lx, 4.85, 0.52);
    archway.add(lGroup);
    lanterns.push(rig);
  });

  archway.add(gateCarvings());
  archway.scale.y=.74;
  group.add(archway);
  ctx.assetLoader.trySwapSlotWithGlb('archway_main', group, archway);

  // Republic Road Merit Stele (left of archway)
  const stele = createMeritStele(mats);
  stele.position.set(-4.2, 0, -2.2);
  group.add(stele);
  const steleMarker = createHotspotMarker(0xe0bd78);
  steleMarker.position.set(-4.2, 2.25, -2.2);
  group.add(steleMarker);

  // ====== Broken Modern "网红打卡牌" (right of archway) ======
  const signGroup = new THREE.Group();
  signGroup.position.set(4.4, 0, -2.1);
  const metalPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.7, roughness: 0.4 })
  );
  metalPost.position.y = 1.1;
  signGroup.add(metalPost);

  const checkinTex = createSignboardTexture(
    '灵佛镇打卡点',
    '网红许愿圣地 · 祈福必灵',
    'goldBlack',
    ctx.maxAnisotropy
  );
  const checkinMat = new THREE.MeshStandardMaterial({
    map: checkinTex,
    emissive: new THREE.Color(0xd99e4e),
    emissiveMap: checkinTex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const checkinBoard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 0.14), checkinMat);
  checkinBoard.position.set(0, 1.78, 0.08);
  checkinBoard.rotation.z = -0.07; // slightly crooked
  checkinBoard.castShadow = true;
  signGroup.add(checkinBoard);
  group.add(signGroup);

  const checkinMarker = createHotspotMarker(0xcf563f);
  checkinMarker.position.set(4.4, 2.7, -2.0);
  group.add(checkinMarker);

  // Spirit Vision blood talismans plastered over the tourist sign
  const talTex = createTalismanDecalTexture('有来无回');
  const talMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 1.08),
    new THREE.MeshBasicMaterial({ map: talTex, transparent: true })
  );
  talMesh.position.set(4.4, 1.8, -1.94);
  talMesh.visible = false;
  group.add(talMesh);
  spiritOnlyObjects.push(talMesh);

  // ====== Western Dense Fog Wall Blocking Return ======
  // Fade all four edges so the barrier reads as mist instead of an opaque screen.
  const curtain = new THREE.PlaneGeometry(14, 8.5, 16, 18);
  const uv = curtain.getAttribute('uv');
  const colors = [];
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    colors.push(1, 1, 1, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * (.85 + .15 * Math.sin(u * 25 + 11 * v)));
  }
  curtain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const fogWallMat = new THREE.MeshBasicMaterial({
    color: 0xaab4bc,
    transparent: true,
    opacity: 0.48,
    vertexColors: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fogCurtains: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const plane = new THREE.Mesh(curtain, fogWallMat);
    plane.rotation.y = Math.PI / 2;
    plane.position.set(-11.6 - i * 0.9, 3.2, 0.5);
    group.add(plane);
    fogCurtains.push(plane);
  }

  // Foreground timber & stone boundary columns for 2.5D parallax
  [-7.2, 6.8].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.0);
    p.position.set(fx, 0, 5.2);
    group.add(p);
  });

  const markers = [steleMarker, checkinMarker];

  return {
    group,
    bounds: { minX: -11.0, maxX: 11.4, minZ: -1.9, maxZ: 3.3 },
    getGroundHeight: () => 0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number, _delta: number, isSpirit: boolean) => {
      // Glitchy neon flicker on the broken tourist sign
      const glitch = Math.sin(elapsed * 23) > 0.75 ? 0.12 : 0.65;
      checkinMat.emissiveIntensity = isSpirit ? 0.18 : glitch;
      fogWallMat.color.setHex(isSpirit ? 0x3b1218 : 0xb5bfc7);
      fogCurtains.forEach((c, i) => {
        c.position.z = 0.5 + Math.sin(elapsed * 0.6 + i) * 0.45;
      });
      markers.forEach((m, i) => {
        m.rotation.y = elapsed * 1.3 + i;
        m.position.y = (i === 0 ? 2.25 : 2.7) + Math.sin(elapsed * 2.1 + i) * 0.08;
      });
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
