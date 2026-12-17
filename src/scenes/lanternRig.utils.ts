import * as THREE from 'three';
import { LanternRig } from './types';
import { createLanternHaloTexture } from '../engine/proceduralTextures';

export function disposeZoneGroup(group: THREE.Group, extra?: Array<{ dispose: () => void }>): void {
  extra?.forEach((d) => d.dispose());
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!mesh.geometry.userData?.shared) mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) if (m && !m.userData?.shared) m.dispose();
  });
}

// Shared immutable lantern geometries + cached paper textures
const lanternGeos = (() => {
  const mark = <T extends THREE.BufferGeometry>(g: T) => { g.userData.shared = true; return g; };
  return {
    cord: mark(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6)),
    topCap: mark(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 10)),
    botCap: mark(new THREE.CylinderGeometry(0.14, 0.11, 0.07, 10)),
    body: mark(new THREE.LatheGeometry(
      [[0.12, -0.23], [0.174, -0.195], [0.211, -0.12], [0.221, 0], [0.211, 0.12], [0.174, 0.195], [0.12, 0.23]]
        .map(([r, y]) => new THREE.Vector2(r, y)), 12)),
    tassel: mark(new THREE.CylinderGeometry(0.02, 0.04, 0.24, 6)),
    marker: mark(new THREE.OctahedronGeometry(0.14, 0)),
  };
})();

const lanternPaperCache: Partial<Record<'warmRed' | 'paleWhite' | 'templeGold', THREE.DataTexture>> = {};
function getLanternPaperTex(style: 'warmRed' | 'paleWhite' | 'templeGold'): THREE.DataTexture {
  const hit = lanternPaperCache[style];
  if (hit) return hit;
  const s = 32, data = new Uint8Array(s * s * 4), pale = style === 'paleWhite';
  for (let y = 0; y < s; y++) {
    const v = 1 - Math.abs((y / (s - 1)) * 2 - 1), rib = y % 4 === 0 ? 0.65 : 1;
    for (let x = 0; x < s; x++) {
      const k = rib * (x % 4 === 0 ? 0.88 : 1), o = (y * s + x) << 2;
      if (pale) {
        const c = (90 + v * 165) * k;
        data[o] = c | 0; data[o + 1] = c | 0; data[o + 2] = (c * 0.96) | 0;
      } else {
        data[o] = Math.min(255, (85 + v * 170) * k) | 0;
        data[o + 1] = Math.min(255, (36 + v * 195) * k) | 0;
        data[o + 2] = Math.min(255, (30 + v * 155) * k) | 0;
      }
      data[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true; tex.userData.shared = true;
  lanternPaperCache[style] = tex;
  return tex;
}

const sharedLanternMats = (() => {
  const mk = (color: number, roughness: number, metalness = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    m.userData.shared = true;
    return m;
  };
  return {
    cord: mk(0x1b1512, 0.9), capDark: mk(0x2a1812, 0.7, 0.15), capPale: mk(0x25262a, 0.7, 0.15),
    tasselRed: mk(0x8e1f1a, 0.9), tasselPale: mk(0x909aa2, 0.9),
  };
})();

const sharedLanternStyleMats: Partial<Record<'warmRed' | 'paleWhite' | 'templeGold', { glowMat: THREE.MeshStandardMaterial; haloMat: THREE.SpriteMaterial; baseColor: number; spiritColor: number }>> = {};
function getLanternStyleMats(style: 'warmRed' | 'paleWhite' | 'templeGold') {
  const hit = sharedLanternStyleMats[style];
  if (hit) return hit;
  const pale = style === 'paleWhite';
  const baseColor = pale ? 0xdde4e8 : style === 'templeGold' ? 0xf5b856 : 0xd9482b;
  const spiritColor = pale ? 0x9bb2c9 : 0xba1c1c;
  const shade = getLanternPaperTex(style);
  const glowMat = new THREE.MeshStandardMaterial({
    color: baseColor, emissive: baseColor, emissiveIntensity: pale ? 1.05 : 1.35, roughness: 0.65, map: shade, emissiveMap: shade,
  });
  glowMat.userData.shared = true;
  const haloMat = new THREE.SpriteMaterial({
    map: createLanternHaloTexture(), color: pale ? 0xc3deff : 0xff8736, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.52, depthWrite: false,
  });
  haloMat.userData.shared = true;
  const entry = { glowMat, haloMat, baseColor, spiritColor };
  sharedLanternStyleMats[style] = entry;
  return entry;
}

export function createLantern(
  style: 'warmRed' | 'paleWhite' | 'templeGold',
  addPointLight: boolean,
  phase: number
): { group: THREE.Group; rig: LanternRig } {
  const root = new THREE.Group(), pivot = new THREE.Group();
  root.userData.isLantern = true;
  root.add(pivot);
  const pale = style === 'paleWhite';
  const { glowMat, haloMat, baseColor, spiritColor } = getLanternStyleMats(style);

  const cord = new THREE.Mesh(lanternGeos.cord, sharedLanternMats.cord); cord.position.y = -0.21;
  const capMat = pale ? sharedLanternMats.capPale : sharedLanternMats.capDark;
  const topCap = new THREE.Mesh(lanternGeos.topCap, capMat); topCap.position.y = -0.44;
  const botCap = new THREE.Mesh(lanternGeos.botCap, capMat); botCap.position.y = -0.92;
  const body = new THREE.Mesh(lanternGeos.body, glowMat); body.position.y = -0.68;
  const bloom = new THREE.Sprite(haloMat); bloom.scale.setScalar(1.95); bloom.position.set(0, -0.68, 0.22);
  const tassel = new THREE.Mesh(lanternGeos.tassel, pale ? sharedLanternMats.tasselPale : sharedLanternMats.tasselRed); tassel.position.y = -1.08;
  pivot.add(cord, topCap, botCap, body, bloom, tassel);

  let light: THREE.PointLight | undefined;
  if (addPointLight) {
    light = new THREE.PointLight(pale ? 0xc2d8e8 : 0xff9e54, pale ? 1.8 : 2.6, 9.5, 1.8);
    light.position.set(0, -0.72, 0.35);
    pivot.add(light);
  }
  return { group: root, rig: { pivot, glowMat, haloMat, light, baseColor, spiritColor, phase } };
}

export function createHotspotMarker(color = 0xd8b16a): THREE.Group {
  const g = new THREE.Group();
  g.userData.isHotspotMarker = true;
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.65 });
  g.add(new THREE.Mesh(lanternGeos.marker, mat));
  return g;
}
