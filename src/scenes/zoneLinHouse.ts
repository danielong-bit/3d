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
  createLantern,
  createStylizedTree,
} from './archBuilders';

/**
 * ⑤ 林家老宅（南偏西）
 * - Stepped bluestone entrance staircase
 * - Grand crimson-mahogany double doors of 林府
 * - Pair of sculpted 3D stone guardian lions on carved plinths
 * - Mixed red & pale-white porch lanterns swaying gently
 * - Courtyard brick enclosure walls + foreground eaves pillars
 */
export function buildLinHouseZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  greyBrickTex.map.repeat.set(3, 2);
  greyBrickTex.bumpMap?.repeat.set(3, 2);

  const plasterTex = createBrickWallTextures(ctx.maxAnisotropy, 'plaster');
  plasterTex.map.repeat.set(3, 2);

  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(14, 5);
  flagstoneTex.bumpMap?.repeat.set(14, 5);
  flagstoneTex.roughnessMap?.repeat.set(14, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  roofTex.map.repeat.set(5, 2);

  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({
      map: greyBrickTex.map,
      bumpMap: greyBrickTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
    }),
    plasterWall: new THREE.MeshStandardMaterial({ map: plasterTex.map, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x6b241d, roughness: 0.85 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x545960, roughness: 0.84 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.7 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.5 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.58, metalness: 0.16 }),
    warmWindow: new THREE.MeshStandardMaterial({
      map: createLatticeWindowTexture(ctx.maxAnisotropy, true),
      emissive: new THREE.Color(0xd19447),
      emissiveIntensity: 0.45,
      roughness: 0.6,
    }),
    dimWindow: new THREE.MeshStandardMaterial({
      map: createLatticeWindowTexture(ctx.maxAnisotropy, false),
      roughness: 0.65,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x9b7942, roughness: 0.34, metalness: 0.84 }),
  };

  const groundMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.8,
    metalness: 0.08,
  });
  wetMaterials.push(groundMat);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 22), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 1.5);
  ground.receiveShadow = true;
  group.add(ground);

  // ====== Grand Lin Family Mansion Facade (林府正门) ======
  const mansion = new THREE.Group();
  mansion.position.set(0, 0, -5.8);

  // Raised stone terrace + 3 stone steps
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.58, 4.8), mats.stonePlinth);
  terrace.position.set(0, 0.29, 1.4);
  terrace.receiveShadow = true;
  mansion.add(terrace);

  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(4.8 + i * 0.4, 0.18, 0.55),
      mats.stonePlinth
    );
    step.position.set(0, 0.48 - i * 0.18, 3.85 + i * 0.42);
    step.receiveShadow = true;
    mansion.add(step);
  }

  // Main courtyard mansion body + flanking white plaster walls
  const centerHall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.8, 4.4), mats.greyBrick);
  centerHall.position.set(0, 3.45, -0.4);
  centerHall.castShadow = true;
  centerHall.receiveShadow = true;
  mansion.add(centerHall);

  [-8.6, 8.6].forEach((wx) => {
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 0.8), mats.plasterWall);
    wingWall.position.set(wx, 2.1, 1.2);
    wingWall.castShadow = true;
    wingWall.receiveShadow = true;
    mansion.add(wingWall);

    const wallRoof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 1.35), mats.roofTile);
    wallRoof.position.set(wx, 4.3, 1.2);
    mansion.add(wallRoof);
  });

  // Recessed Mahogany Double Doors (红木双开大门)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.35, 0.42), mats.darkWood);
  doorFrame.position.set(0, 2.25, 1.85);
  mansion.add(doorFrame);

  const redDoors = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.05, 0.18), mats.lacquerRedWood);
  redDoors.position.set(0, 2.12, 1.92);
  mansion.add(redDoors);

  // Brass knockers & studs
  [-0.45, 0.45].forEach((kx) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), mats.bronzeMetal);
    ring.position.set(kx, 1.95, 2.05);
    mansion.add(ring);
  });

  // Porch pillars & overhanging tiled roof canopy
  [-2.6, 2.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 3.9, 10), mats.lacquerRedWood);
    col.position.set(cx, 2.5, 3.15);
    col.castShadow = true;
    mansion.add(col);
  });

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 2.5), mats.roofTile);
  porchRoof.position.set(0, 4.65, 2.7);
  porchRoof.rotation.x = 0.22;
  porchRoof.castShadow = true;
  mansion.add(porchRoof);

  const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.34, 5.8), mats.roofTile);
  upperRoof.position.set(0, 6.65, -0.2);
  upperRoof.rotation.x = 0.16;
  upperRoof.castShadow = true;
  mansion.add(upperRoof);

  // Plaque: 林府
  const plaqueTex = createSignboardTexture('林 府', '民国旧宅 · 祖堂', 'goldBlack', ctx.maxAnisotropy);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.9, 0.14),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.55 })
  );
  plaque.position.set(0, 4.05, 3.15);
  mansion.add(plaque);

  // Porch Red & White Lanterns (门廊红白灯笼)
  const leftRed = createLantern('warmRed', true, 0.4);
  leftRed.group.position.set(-2.2, 4.25, 3.55);
  mansion.add(leftRed.group);
  lanterns.push(leftRed.rig);

  const rightWhite = createLantern('paleWhite', true, 2.1);
  rightWhite.group.position.set(2.2, 4.25, 3.55);
  mansion.add(rightWhite.group);
  lanterns.push(rightWhite.rig);

  // ====== Pair of Sculpted 3D Stone Guardian Lions (门前石狮子) ======
  const createStoneLion = () => {
    const lion = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 1.05), mats.stonePlinth);
    plinth.position.y = 0.36;
    plinth.castShadow = true;
    lion.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.72), mats.stonePlinth);
    body.position.set(0, 1.02, 0);
    body.castShadow = true;
    lion.add(body);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.stonePlinth);
    head.position.set(0, 1.46, 0.22);
    head.castShadow = true;
    lion.add(head);

    const redRibbon = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.04, 6, 12),
      mats.lacquerRedWood
    );
    redRibbon.rotation.x = Math.PI / 2;
    redRibbon.position.set(0, 1.24, 0.15);
    lion.add(redRibbon);
    return lion;
  };

  const leftLion = createStoneLion();
  leftLion.position.set(-3.2, 0, -1.6);
  group.add(leftLion);

  const rightLion = createStoneLion();
  rightLion.position.set(3.2, 0, -1.6);
  group.add(rightLion);

  group.add(mansion);
  ctx.assetLoader.trySwapSlotWithGlb('lin_house_main', group, mansion);

  // Spirit Vision ancestor seals on doors
  const talTex = createTalismanDecalTexture('林氏宗祠');
  [-0.85, 0.85].forEach((tx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 1.1),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true })
    );
    m.position.set(tx, 2.35, -3.72);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // Courtyard cypress trees
  const t1 = createStylizedTree('cypress', mats);
  t1.position.set(-7.5, 0, -7.8);
  group.add(t1);
  const t2 = createStylizedTree('cypress', mats);
  t2.position.set(7.8, 0, -7.8);
  group.add(t2);

  // Foreground corridor pillars
  [-7.4, 7.4].forEach((fx) => {
    const p = createForegroundPillar(mats, 5.2);
    p.position.set(fx, 0, 5.2);
    group.add(p);
  });

  const doorMarker = createHotspotMarker(0xcf563f);
  doorMarker.position.set(0, 3.2, -2.5);
  group.add(doorMarker);

  const lionMarker = createHotspotMarker(0xd8b16a);
  lionMarker.position.set(-3.2, 2.2, -1.6);
  group.add(lionMarker);

  return {
    group,
    bounds: { minX: -10.2, maxX: 10.2, minZ: -2.2, maxZ: 3.6 },
    getGroundHeight: (x: number, z: number) => {
      if (Math.abs(x) < 2.8 && z < -0.9) {
        return THREE.MathUtils.clamp((-0.9 - z) * 0.45, 0, 0.56);
      }
      return 0;
    },
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number) => {
      doorMarker.rotation.y = elapsed * 1.4;
      doorMarker.position.y = 3.2 + Math.sin(elapsed * 2.2) * 0.08;
      lionMarker.rotation.y = elapsed * 1.2 + 1;
      lionMarker.position.y = 2.2 + Math.sin(elapsed * 2.0 + 1) * 0.07;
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
