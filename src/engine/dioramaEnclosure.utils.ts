import * as THREE from 'three';
import type { ZoneId } from '../data/worldMap';
import type { ZoneSceneResult } from '../scenes/types';
import { createBrickWallTextures, createFlagstoneTextures, createRoofTileTexture } from './proceduralTextures';

export interface PerimeterEnclosure {
  group: THREE.Group;
  update: (time: number, rain: boolean, spirit: boolean) => void;
  dispose: () => void;
}

const pseudo = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

/**
 * Builds 100% viewport-filling side curtains, extended ground skirt, back courtyard
 * silhouettes, mossy rock cliffs, dense pine groves, and a distant sky-mist curtain
 * around every outdoor zone so the locked -10° 2.5D camera never exposes empty void.
 */
export function buildPerimeterEnclosure(zone: ZoneSceneResult, id: ZoneId, seed: number): PerimeterEnclosure {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const keepGeo = <T extends THREE.BufferGeometry>(g: T) => { geos.push(g); return g; };
  const keepMat = <T extends THREE.Material>(m: T) => { mats.push(m); return m; };

  const isTemple = id === 'zone_2_temple';
  const isWild = id === 'zone_8_graveyard' || id === 'zone_9_archway' || id === 'zone_7_pier';

  // 1. Extended terrain skirt so ground never terminates inside camera frustum
  const skirtTex = createFlagstoneTextures(2);
  skirtTex.map.repeat.set(34, 18);
  const skirtMat = keepMat(new THREE.MeshStandardMaterial({
    map: skirtTex.map,
    color: isWild ? 0x3b423a : 0x4b4a46,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const skirt = new THREE.Mesh(keepGeo(new THREE.PlaneGeometry(180, 110)), skirtMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(0, -0.08, -16);
  skirt.receiveShadow = true;
  group.add(skirt);

  // 2. Full-horizon atmospheric sky/mist curtain behind the mountain ridges (eliminates top-edge black void)
  const skyMat = keepMat(new THREE.MeshBasicMaterial({ color: 0x5c727e, fog: false, toneMapped: false }));
  const skyCurtain = new THREE.Mesh(keepGeo(new THREE.PlaneGeometry(210, 64)), skyMat);
  skyCurtain.position.set(0, 18, -38);
  group.add(skyCurtain);

  // 3. Textured courtyard wing walls & dark tile coping flanking both sides of zone.bounds
  const wallTint = isTemple ? 'templeRed' : isWild ? 'grey' : 'plaster';
  const wallTex = createBrickWallTextures(2, wallTint);
  wallTex.map.repeat.set(6, 2);
  const roofTex = createRoofTileTexture(2);
  roofTex.map.repeat.set(6, 1);

  const wallMat = keepMat(new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.04,
    color: isTemple ? 0x8e332b : isWild ? 0x595e5b : 0xb2aa9a,
    roughness: 0.88,
  }));
  const roofMat = keepMat(new THREE.MeshStandardMaterial({
    map: roofTex.map,
    color: 0x2b3136,
    roughness: 0.78,
  }));
  const rockMat = keepMat(new THREE.MeshStandardMaterial({ color: 0x3e4541, roughness: 0.95 }));
  const trunkMat = keepMat(new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.92 }));
  const foliageMatA = keepMat(new THREE.MeshStandardMaterial({ color: 0x263a2e, roughness: 0.88 }));
  const foliageMatB = keepMat(new THREE.MeshStandardMaterial({ color: 0x1e2f26, roughness: 0.9 }));

  const wallGeo = keepGeo(new THREE.BoxGeometry(1.1, 4.4, 24));
  const copingGeo = keepGeo(new THREE.BoxGeometry(1.55, 0.42, 24.4));
  const outerWallGeo = keepGeo(new THREE.BoxGeometry(24, 5.4, 1.2));
  const outerCopingGeo = keepGeo(new THREE.BoxGeometry(24.6, 0.48, 1.7));

  const leftEdge = zone.bounds.minX - 1.9;
  const rightEdge = zone.bounds.maxX + 1.9;

  for (const side of [-1, 1] as const) {
    const edgeX = side < 0 ? leftEdge : rightEdge;
    if (!isWild) {
      // Side courtyard wing wall running deep along Z
      const wing = new THREE.Mesh(wallGeo, wallMat);
      wing.position.set(edgeX + side * 0.9, 2.1, -3.5);
      wing.receiveShadow = true;
      const cap = new THREE.Mesh(copingGeo, roofMat);
      cap.position.set(edgeX + side * 0.9, 4.42, -3.5);
      group.add(wing, cap);

      // Transverse extension wall sealing far-left & far-right camera margins
      const ext = new THREE.Mesh(outerWallGeo, wallMat);
      ext.position.set(edgeX + side * 12.8, 2.6, -4.8);
      const extCap = new THREE.Mesh(outerCopingGeo, roofMat);
      extCap.position.set(edgeX + side * 12.8, 5.42, -4.8);
      group.add(ext, extCap);
    }

    // Layered cliff rock outcrops along left & right edges (blocks side void cleanly)
    const rockGeo = keepGeo(new THREE.DodecahedronGeometry(1, 0));
    for (let i = 0; i < 6; i++) {
      const r = pseudo(seed * 19 + side * 7 + i * 3);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const sx = 2.4 + r * 3.8;
      const sy = 2.6 + pseudo(i * 11 + seed) * 4.4;
      const sz = 2.2 + pseudo(i * 5 + seed) * 3.2;
      rock.scale.set(sx, sy, sz);
      rock.position.set(edgeX + side * (2.6 + i * 2.7), sy * 0.42, 4.5 - i * 3.4);
      rock.rotation.y = r * Math.PI;
      group.add(rock);
    }
  }

  // 4. Distant continuous background wall + roof silhouette line (seals gaps between hero buildings)
  const backWall = new THREE.Mesh(keepGeo(new THREE.BoxGeometry(108, 4.8, 1.0)), wallMat);
  backWall.position.set(0, 2.25, -11.4);
  const backCap = new THREE.Mesh(keepGeo(new THREE.BoxGeometry(108, 0.72, 1.9)), roofMat);
  backCap.position.set(0, 4.85, -11.4);
  group.add(backWall, backCap);

  // 5. Instanced dense perimeter pine forest flanking left, right, and deep horizon
  const trunkGeo = keepGeo(new THREE.CylinderGeometry(0.14, 0.24, 2.4, 6));
  const crownGeoA = keepGeo(new THREE.ConeGeometry(1.45, 3.2, 7));
  const crownGeoB = keepGeo(new THREE.ConeGeometry(1.12, 2.6, 7));

  const treePositions: Array<[number, number, number]> = [];
  for (const side of [-1, 1] as const) {
    const edgeX = side < 0 ? leftEdge : rightEdge;
    for (let i = 0; i < 12; i++) {
      const n1 = pseudo(seed * 31 + i * 7 + side * 13);
      const n2 = pseudo(seed * 17 + i * 11 + side * 5);
      treePositions.push([
        edgeX + side * (2.2 + n1 * 14.5),
        5.8 - i * 1.9 + (n2 - 0.5) * 1.6,
        0.95 + n1 * 0.65,
      ]);
    }
  }
  for (let i = 0; i < 18; i++) {
    const n1 = pseudo(seed * 23 + i * 9);
    treePositions.push([
      -34 + i * 4.0 + (n1 - 0.5) * 1.8,
      -10.2 - n1 * 4.6,
      1.15 + n1 * 0.7,
    ]);
  }

  const count = treePositions.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const crownsLow = new THREE.InstancedMesh(crownGeoA, foliageMatA, count);
  const crownsHigh = new THREE.InstancedMesh(crownGeoB, foliageMatB, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const [tx, tz, sc] = treePositions[i];
    dummy.position.set(tx, 1.15 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, pseudo(i * 13 + seed) * Math.PI, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.1 * sc, tz);
    dummy.updateMatrix();
    crownsLow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.75 * sc, tz);
    dummy.updateMatrix();
    crownsHigh.setMatrixAt(i, dummy.matrix);
  }
  trunks.computeBoundingSphere();
  crownsLow.computeBoundingSphere();
  crownsHigh.computeBoundingSphere();
  group.add(trunks, crownsLow, crownsHigh);

  const _skyTarget = new THREE.Color();
  return {
    group,
    update(_time, rain, spirit) {
      _skyTarget.setHex(spirit ? 0x26090e : rain ? 0x455b6c : 0x8ea1ac);
      skyMat.color.lerp(_skyTarget, 0.08);
    },
    dispose() {
      skirtTex.map.dispose(); skirtTex.bumpMap?.dispose(); skirtTex.normalMap?.dispose(); skirtTex.roughnessMap?.dispose();
      wallTex.map.dispose(); wallTex.bumpMap?.dispose(); wallTex.normalMap?.dispose();
      roofTex.map.dispose(); roofTex.bumpMap?.dispose(); roofTex.normalMap?.dispose();
      trunks.dispose(); crownsLow.dispose(); crownsHigh.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
