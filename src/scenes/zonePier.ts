import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig, NpcBillboardRig } from './types';
import {
  createBrickWallTextures,
  createFlagstoneTextures,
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
  createLantern,
  createStylizedTree,
} from './archBuilders';

/**
 * ⑦ 码头渡口（东南）
 * - 青雾水巷运河 dark reflective water
 * - Wooden pile jetty / trestle bridge extending along the waterfront
 * - Moored traditional black-awning wooden boat (乌篷木舟) gently bobbing on water
 * - Dim yellow old ticket booth (昏黄旧售票亭)
 * - Dual-state pixel NPC: Boatman Lao Jiang (船夫老蒋)
 */
export function buildPierZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];
  const npcBillboards: NpcBillboardRig[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  const flagstoneTex = createFlagstoneTextures(ctx.maxAnisotropy);
  flagstoneTex.map.repeat.set(14, 5);
  flagstoneTex.bumpMap?.repeat.set(14, 5);
  flagstoneTex.roughnessMap?.repeat.set(14, 5);

  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');
  const redWoodTex = createWoodTexture(ctx.maxAnisotropy, 'lacquerRed');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({ map: greyBrickTex.map, roughness: 0.88 }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0xbeb7a8, roughness: 0.9 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x6b241d, roughness: 0.85 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.85 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.78 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ map: redWoodTex, roughness: 0.6 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.62 }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xe6b45a,
      emissive: new THREE.Color(0xd99b3a),
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }),
    dimWindow: new THREE.MeshStandardMaterial({ color: 0x4b5a60 }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x8f7242, roughness: 0.35, metalness: 0.8 }),
  };

  // Canal Water stretching behind the wooden pier
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x15252c,
    emissive: new THREE.Color(0x0a1419),
    roughness: 0.14,
    metalness: 0.52,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 28), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.95, -8.5);
  group.add(water);

  // Stone bank & timber plank wharf (木桩栈桥)
  const dockMat = new THREE.MeshStandardMaterial({
    map: flagstoneTex.map,
    bumpMap: flagstoneTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: flagstoneTex.roughnessMap,
    roughness: 0.76,
    metalness: 0.1,
  });
  wetMaterials.push(dockMat);

  const embankment = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 8.2), dockMat);
  embankment.position.set(0, -0.6, 2.2);
  embankment.receiveShadow = true;
  group.add(embankment);

  // Projecting wooden pile jetty platform
  const jettyDeck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.26, 3.6), mats.darkWood);
  jettyDeck.position.set(1.5, -0.08, -2.5);
  jettyDeck.castShadow = true;
  jettyDeck.receiveShadow = true;
  group.add(jettyDeck);

  // Timber mooring piles submerged in canal water
  for (let px = -4.8; px <= 7.8; px += 2.1) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 8), mats.darkWood);
    pile.position.set(px, -0.4, -4.1);
    pile.castShadow = true;
    group.add(pile);
  }

  // ====== Moored Black-Awning Wooden Boat (泊岸乌篷木舟) ======
  const boat = new THREE.Group();
  boat.position.set(3.2, -0.82, -5.8);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 1.38), mats.darkWood);
  hull.castShadow = true;
  boat.add(hull);

  // Tapered bow & stern prows
  [-2.4, 2.4].forEach((bx) => {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.0, 4), mats.darkWood);
    prow.rotation.z = bx > 0 ? -Math.PI / 2 : Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(bx, 0.12, 0);
    boat.add(prow);
  });

  // Arched bamboo-woven black awning canopy (乌篷)
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.92 });
  const awning = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 2.2, 10, 1, false, 0, Math.PI),
    awningMat
  );
  awning.rotation.z = Math.PI / 2;
  awning.rotation.y = Math.PI / 2;
  awning.position.set(-0.1, 0.25, 0);
  awning.castShadow = true;
  boat.add(awning);

  // Bow warm lantern
  const boatLantern = createLantern('warmRed', true, 0.7);
  boatLantern.group.position.set(2.1, 1.15, 0);
  boat.add(boatLantern.group);
  lanterns.push(boatLantern.rig);

  group.add(boat);
  ctx.assetLoader.trySwapSlotWithGlb('pier_boat', group, boat);

  // ====== Dim Yellow Old Ticket Booth (昏黄旧售票亭) ======
  const booth = new THREE.Group();
  booth.position.set(-4.6, 0, -2.9);

  const boothBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 2.2), mats.darkWood);
  boothBody.position.y = 1.375;
  boothBody.castShadow = true;
  booth.add(boothBody);

  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.8), mats.roofTile);
  boothRoof.position.y = 2.86;
  boothRoof.castShadow = true;
  booth.add(boothRoof);

  const ticketWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.85), mats.warmWindow);
  ticketWindow.position.set(0, 1.55, 1.12);
  booth.add(ticketWindow);

  const boothLight = new THREE.PointLight(0xffb859, 2.2, 8.0, 1.7);
  boothLight.position.set(0, 1.7, 1.6);
  booth.add(boothLight);

  const boothPlaqueTex = createSignboardTexture('灵佛渡口', '售票处 · 民国廿六年', 'goldBlack', ctx.maxAnisotropy);
  const boothPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.68, 0.1),
    new THREE.MeshStandardMaterial({ map: boothPlaqueTex, roughness: 0.6 })
  );
  boothPlaque.position.set(0, 2.45, 1.16);
  booth.add(boothPlaque);

  group.add(booth);
  ctx.assetLoader.trySwapSlotWithGlb('pier_ticket_booth', group, booth);

  // Spirit Vision ghostly talismans hovering above water
  const talTex = createTalismanDecalTexture('摆渡无归');
  [-1.8, 3.2, 7.0].forEach((tx, idx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.92),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true, side: THREE.DoubleSide })
    );
    m.position.set(tx, 1.1 + idx * 0.25, -6.4);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // Dual-State NPC: Boatman Lao Jiang (船夫老蒋)
  const jiangPair = createTownsfolkNpcSprites('elder');
  disposables.push(jiangPair);
  const jiangSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: jiangPair.surface, transparent: true, alphaTest: 0.1 })
  );
  jiangSprite.scale.set(1.24, 1.88, 1);
  jiangSprite.position.set(2.4, 0.94, 0.0);
  group.add(jiangSprite);

  const jiangShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.55),
    new THREE.MeshBasicMaterial({
      map: ctx.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  jiangShadow.rotation.x = -Math.PI / 2;
  jiangShadow.position.set(2.4, 0.03, 0.0);
  group.add(jiangShadow);

  npcBillboards.push({
    sprite: jiangSprite,
    surfaceTex: jiangPair.surface,
    spiritTex: jiangPair.spirit,
  });

  // Weeping willows & foreground mooring bollards
  const w1 = createStylizedTree('willow', mats);
  w1.position.set(-8.6, 0, -2.4);
  group.add(w1);

  [-7.5, 7.6].forEach((fx) => {
    const p = createForegroundPillar(mats, 4.9);
    p.position.set(fx, 0, 5.1);
    group.add(p);
  });

  const boothMarker = createHotspotMarker(0xe0bd78);
  boothMarker.position.set(-4.6, 3.35, -1.8);
  group.add(boothMarker);

  return {
    group,
    bounds: { minX: -10.8, maxX: 10.8, minZ: -3.2, maxZ: 3.1 },
    getGroundHeight: () => 0,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards,
    update: (elapsed: number, _delta: number, isSpirit: boolean) => {
      // Gentle boat bobbing & roll on canal water
      boat.position.y = -0.82 + Math.sin(elapsed * 1.45) * 0.06;
      boat.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
      waterMat.color.setHex(isSpirit ? 0x1c1116 : 0x15252c);
      boothMarker.rotation.y = elapsed * 1.3;
      boothMarker.position.y = 3.35 + Math.sin(elapsed * 2.0) * 0.08;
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
