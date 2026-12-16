import * as THREE from 'three';
import { ZoneBuildContext, ZoneSceneResult, LanternRig } from './types';
import {
  createBrickWallTextures,
  createRoofTileTexture,
  createTalismanDecalTexture,
  createWoodTexture,
} from '../engine/proceduralTextures';
import {
  SharedArchMaterials,
  createForegroundPillar,
  createHotspotMarker,
  createLantern,
} from './archBuilders';

/**
 * ⑧ 荒山乱葬岗（东）
 * - Undulating hillside terrain (smooth mathematical getGroundHeight slope!)
 * - Gnarled twisted dead trees
 * - Swaying pale-white paper lanterns on bamboo poles
 * - Staggered tombstones + 4 Master Zhijing hand-carved wooden nameless tablets (Act 4A puzzle!)
 * - Distant abandoned charnel house (旧义庄) silhouette looming in eastern mist
 */
export function buildGraveyardZone(ctx: ZoneBuildContext): ZoneSceneResult {
  const group = new THREE.Group();
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const spiritOnlyObjects: THREE.Object3D[] = [];
  const lanterns: LanternRig[] = [];

  const greyBrickTex = createBrickWallTextures(ctx.maxAnisotropy, 'grey');
  const roofTex = createRoofTileTexture(ctx.maxAnisotropy);
  const darkWoodTex = createWoodTexture(ctx.maxAnisotropy, 'dark');

  const mats: SharedArchMaterials = {
    greyBrick: new THREE.MeshStandardMaterial({ map: greyBrickTex.map, roughness: 0.9 }),
    plasterWall: new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.94 }),
    templeRedWall: new THREE.MeshStandardMaterial({ color: 0x5c231e, roughness: 0.9 }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0x4f555c, roughness: 0.88 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.82 }),
    lacquerRedWood: new THREE.MeshStandardMaterial({ color: 0x4d201c, roughness: 0.72 }),
    roofTile: new THREE.MeshStandardMaterial({ map: roofTex.map, roughness: 0.7 }),
    warmWindow: new THREE.MeshStandardMaterial({ color: 0x808c92 }),
    dimWindow: new THREE.MeshStandardMaterial({ color: 0x424d52 }),
    bronzeMetal: new THREE.MeshStandardMaterial({ color: 0x7a6544, roughness: 0.4, metalness: 0.78 }),
  };

  // Undulating hill elevation function
  const getGroundHeight = (x: number, z: number): number => {
    const mound = Math.sin(x * 0.22) * 0.42 + Math.cos(z * 0.35) * 0.22;
    const slope = THREE.MathUtils.clamp(-z * 0.08, -0.2, 0.55);
    return Math.max(0, mound + slope + 0.35);
  };

  // Displaced undulating hillside mesh
  const hillGeo = new THREE.PlaneGeometry(54, 28, 42, 24);
  hillGeo.rotateX(-Math.PI / 2);
  const posAttr = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, getGroundHeight(vx, vz));
  }
  hillGeo.computeVertexNormals();

  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f2a,
    roughness: 0.94,
    metalness: 0.04,
  });
  wetMaterials.push(soilMat);

  const terrain = new THREE.Mesh(hillGeo, soilMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // ====== 4 Master Zhijing Hand-Carved Wooden Nameless Tablets + 4 White Paper Lanterns (Center) ======
  [-2.4, -0.8, 0.8, 2.4].forEach((tx, idx) => {
    const ty = getGroundHeight(tx, -2.3);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.09), mats.darkWood);
    tablet.position.set(tx, ty + 0.52, -2.3);
    tablet.rotation.z = (idx - 1.5) * 0.05;
    tablet.castShadow = true;
    group.add(tablet);

    // Bamboo lantern pole behind each wooden tablet
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.6, 6), mats.darkWood);
    pole.position.set(tx + 0.38, ty + 1.3, -2.6);
    group.add(pole);

    const { group: lGroup, rig } = createLantern('paleWhite', idx === 1 || idx === 2, idx * 1.4);
    lGroup.position.set(tx + 0.38, ty + 2.55, -2.45);
    group.add(lGroup);
    lanterns.push(rig);
  });

  // ====== Staggered Weathered Stone Tombstones ======
  const graveCoords = [
    [-7.8, -1.8, 0.14],
    [-6.1, -3.5, -0.09],
    [-4.5, -1.5, 0.07],
    [4.4, -2.0, -0.11],
    [5.8, -3.8, 0.15],
    [8.2, -1.9, -0.08],
    [-3.2, -5.2, 0.06],
    [2.6, -5.4, -0.12],
  ];
  graveCoords.forEach(([gx, gz, rot]) => {
    const gy = getGroundHeight(gx, gz);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), soilMat);
    mound.scale.set(1.15, 0.45, 1.3);
    mound.position.set(gx, gy + 0.12, gz - 0.55);
    group.add(mound);

    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.38, 0.2), mats.stonePlinth);
    stone.position.set(gx, gy + 0.65, gz);
    stone.rotation.z = rot;
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  });

  // ====== Gnarled Twisted Dead Trees (扭曲枯树) ======
  const createDeadTree = (x: number, z: number, scale = 1) => {
    const y = getGroundHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    tree.scale.setScalar(scale);

    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.25, 1.4, 0.1),
      new THREE.Vector3(-0.2, 2.9, -0.15),
      new THREE.Vector3(0.15, 4.4, 0.1),
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.22, 6, false), mats.darkWood);
    trunk.castShadow = true;
    tree.add(trunk);

    [
      [new THREE.Vector3(0.1, 2.2, 0), new THREE.Vector3(1.5, 3.4, 0.3)],
      [new THREE.Vector3(-0.15, 2.7, -0.1), new THREE.Vector3(-1.6, 4.1, -0.2)],
      [new THREE.Vector3(0.05, 3.6, 0), new THREE.Vector3(1.1, 5.1, -0.3)],
    ].forEach(([a, b]) => {
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 0.35;
      const bCurve = new THREE.CatmullRomCurve3([a, mid, b]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.085, 5, false), mats.darkWood);
      tree.add(branch);
    });

    return tree;
  };

  group.add(createDeadTree(-7.2, -4.8, 1.15));
  group.add(createDeadTree(5.4, -5.6, 1.05));
  group.add(createDeadTree(-1.8, -6.8, 0.95));

  // ====== Abandoned Charnel House Silhouette in Eastern Mist (旧义庄轮廓) ======
  const yizhuang = new THREE.Group();
  yizhuang.position.set(8.6, getGroundHeight(8.6, -7.8), -7.8);
  const yBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 3.8), mats.greyBrick);
  yBody.position.y = 1.7;
  yizhuang.add(yBody);
  const yRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.28, 4.6), mats.roofTile);
  yRoof.position.y = 3.55;
  yRoof.rotation.z = -0.06; // partially collapsed roof
  yizhuang.add(yRoof);
  group.add(yizhuang);
  ctx.assetLoader.trySwapSlotWithGlb('graveyard_charnel_house', group, yizhuang);

  // Spirit Vision crimson spirit wisps / talismans above graves
  const talTex = createTalismanDecalTexture('魂归无处');
  [-4.5, 0.0, 4.4].forEach((tx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.88),
      new THREE.MeshBasicMaterial({ map: talTex, transparent: true, side: THREE.DoubleSide })
    );
    m.position.set(tx, getGroundHeight(tx, -2.5) + 1.8, -2.5);
    m.visible = false;
    group.add(m);
    spiritOnlyObjects.push(m);
  });

  // Foreground gnarled posts for 2.5D parallax
  [-8.0, 8.2].forEach((fx) => {
    const p = createForegroundPillar(mats, 4.8);
    p.position.set(fx, getGroundHeight(fx, 4.9), 4.9);
    group.add(p);
  });

  const tabletsMarker = createHotspotMarker(0xcf563f);
  tabletsMarker.position.set(0, getGroundHeight(0, -2.2) + 2.35, -2.2);
  group.add(tabletsMarker);

  const charnelMarker = createHotspotMarker(0x9fb8c9);
  charnelMarker.position.set(6.4, getGroundHeight(6.4, -2.6) + 2.1, -2.6);
  group.add(charnelMarker);

  return {
    group,
    bounds: { minX: -11.4, maxX: 11.4, minZ: -2.1, maxZ: 3.1 },
    getGroundHeight,
    wetMaterials,
    spiritOnlyObjects,
    lanterns,
    npcBillboards: [],
    update: (elapsed: number) => {
      tabletsMarker.rotation.y = elapsed * 1.4;
      tabletsMarker.position.y = getGroundHeight(0, -2.2) + 2.35 + Math.sin(elapsed * 2.2) * 0.08;
      charnelMarker.rotation.y = elapsed * 1.2 + 1;
      charnelMarker.position.y =
        getGroundHeight(6.4, -2.6) + 2.1 + Math.sin(elapsed * 2.0 + 1) * 0.08;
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
