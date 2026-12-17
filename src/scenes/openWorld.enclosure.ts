import * as THREE from 'three';
import { createSkyDome, SkyMode } from '../engine/SkyDome';
import { createHorizonBackdropRings, HorizonLayer } from '../engine/HorizonBackdropRing';
import { createFlagstoneTextures } from '../engine/proceduralTextures';
import { createCrossPlaneFoliageGeometry, getFoliageTexture } from './foliageTextures.utils';
import type { SharedArchMaterials } from './archBuilders';
import type { CollisionRegistry } from '../engine/CollisionRegistry';

export type EnvTextureSlot = 'sky_sunny' | 'sky_rain' | 'sky_spirit' | 'horizon_town' | 'horizon_mountains';

export interface OpenWorldEnclosureHandle {
  group: THREE.Group;
  update: (delta: number, isRain: boolean, isSpirit: boolean, isAsh: boolean) => void;
  setEnvTexture: (slot: EnvTextureSlot, url: string) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

/**
 * Compact 116m × 88m enclosed Jiangnan perimeter:
 * 360° SkyDome (R=122) + dual dark HorizonBackdropRings (R=84/106) +
 * continuous high horse-head brick perimeter walls + instanced ink pine/bamboo silhouettes.
 */
export function buildOpenWorldEnclosure(
  mats: SharedArchMaterials,
  registry: CollisionRegistry,
  maxAnisotropy: number
): OpenWorldEnclosureHandle {
  const group = new THREE.Group();
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];

  const skyDome = createSkyDome();
  const horizonRings = createHorizonBackdropRings();
  group.add(skyDome.mesh, horizonRings.group);

  // Dark wet slate-ink outer ground skirt bridging town walls to horizon ring
  const earthTex = createFlagstoneTextures(maxAnisotropy);
  earthTex.map.repeat.set(22, 22);
  const skirtGeo = new THREE.RingGeometry(56, 120, 36);
  const skirtMat = new THREE.MeshStandardMaterial({
    map: earthTex.map, color: 0x161d22, roughness: 0.94, metalness: 0.02,
  });
  ownedGeos.push(skirtGeo); ownedMats.push(skirtMat);
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(0, -0.26, -2);
  group.add(skirt);

  // Continuous tall Jiangnan horse-head perimeter walls sealing the compact 116m × 88m town
  const wallH = 4.4;
  const perimeterSpecs: Array<{ x: number; z: number; w: number; d: number; alongX: boolean; label: string }> = [
    { x: 0, z: -47.2, w: 120, d: 0.9, alongX: true, label: '镇北青砖马头围墙' },
    { x: 0, z: 43.2, w: 120, d: 0.9, alongX: true, label: '镇南运河堤墙' },
    { x: -59.2, z: -2, w: 0.9, d: 92, alongX: false, label: '镇西青砖马头围墙' },
    { x: 59.2, z: -2, w: 0.9, d: 92, alongX: false, label: '镇东青砖马头围墙' },
  ];

  const gableGeo = new THREE.BoxGeometry(1.1, 1.5, 1.1);
  const gableCapGeo = new THREE.BoxGeometry(1.38, 0.24, 1.3);
  ownedGeos.push(gableGeo, gableCapGeo);
  const gableMatrices: THREE.Matrix4[] = [];

  for (const s of perimeterSpecs) {
    const baseY = s.z < -30 ? 1.8 : 0;
    const h = wallH + (s.z < -30 ? 1.2 : 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, h, s.d), mats.greyBrick);
    body.position.set(s.x, baseY + h * 0.5 - 0.2, s.z);
    body.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.1, 0.55, s.d + 0.2), mats.stonePlinth);
    plinth.position.set(s.x, baseY + 0.2, s.z);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.2, 0.28, s.d + 0.36), mats.roofTile);
    coping.position.set(s.x, baseY + h - 0.1, s.z);
    group.add(plinth, body, coping);

    registry.registerExplicitBox(
      {
        minX: s.x - s.w * 0.5 - 0.2, maxX: s.x + s.w * 0.5 + 0.2,
        minZ: s.z - s.d * 0.5 - 0.2, maxZ: s.z + s.d * 0.5 + 0.2,
        minY: baseY, maxY: baseY + h + 1.5, label: s.label,
      },
      group,
      h
    );

    const span = s.alongX ? s.w : s.d;
    const count = Math.floor(span / 10);
    for (let i = 0; i <= count; i++) {
      const offset = -span * 0.5 + i * 10;
      _dummy.position.set(s.alongX ? s.x + offset : s.x, baseY + h + 0.5, s.alongX ? s.z : s.z + offset);
      _dummy.rotation.set(0, s.alongX ? 0 : Math.PI * 0.5, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      gableMatrices.push(_dummy.matrix.clone());
    }
  }

  const gableInst = new THREE.InstancedMesh(gableGeo, mats.greyBrick, gableMatrices.length);
  const gableCapInst = new THREE.InstancedMesh(gableCapGeo, mats.roofTile, gableMatrices.length);
  gableMatrices.forEach((m, i) => {
    gableInst.setMatrixAt(i, m);
    const capM = m.clone();
    capM.elements[13] += 0.82;
    gableCapInst.setMatrixAt(i, capM);
  });
  gableInst.instanceMatrix.needsUpdate = true;
  gableCapInst.instanceMatrix.needsUpdate = true;
  group.add(gableInst, gableCapInst);

  // Instanced ink pine & bamboo silhouettes hugging the outside of the perimeter wall
  const addPerimeterGrove = (kind: 'pine' | 'bamboo', count: number, rMin: number, rMax: number, w: number, h: number) => {
    const geo = createCrossPlaneFoliageGeometry(w, h);
    const mat = new THREE.MeshStandardMaterial({
      map: getFoliageTexture(kind), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92,
    });
    ownedGeos.push(geo); ownedMats.push(mat);
    const inst = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 5) * 0.03;
      const rx = rMin + ((i * 19) % (rMax - rMin));
      const rz = rx * 0.78;
      const x = Math.cos(a) * rx;
      const z = -2 + Math.sin(a) * rz;
      const sc = 0.95 + ((i * 17) % 8) * 0.08;
      _dummy.position.set(x, z < -34 ? 1.4 : -0.1, z);
      _dummy.rotation.set(0, (i * 1.13) % (Math.PI * 2), 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  addPerimeterGrove('pine', 56, 62, 76, 5.8, 9.8);
  addPerimeterGrove('bamboo', 38, 59, 68, 4.0, 7.2);

  return {
    group,
    update(delta, isRain, isSpirit, isAsh) {
      skyDome.update(delta, isRain, isSpirit, isAsh);
      horizonRings.update(isRain, isSpirit, isAsh);
    },
    setEnvTexture(slot, url) {
      if (slot === 'sky_sunny' || slot === 'sky_rain' || slot === 'sky_spirit') {
        skyDome.setCustomTexture(slot.replace('sky_', '') as SkyMode, url);
      } else {
        horizonRings.setCustomTexture(slot as HorizonLayer, url);
      }
    },
    dispose() {
      skyDome.dispose();
      horizonRings.dispose();
      earthTex.map.dispose(); earthTex.bumpMap?.dispose(); earthTex.normalMap?.dispose(); earthTex.roughnessMap?.dispose();
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}
