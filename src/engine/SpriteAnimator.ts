import * as THREE from 'three';
import { chromaKeyRegion } from './chromaKey.utils';

const _worldPos = new THREE.Vector3();

export interface PixelBillboardRig {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  geometry: THREE.PlaneGeometry;
  dispose: () => void;
}

/**
 * Creates a bottom-anchored billboard quad (y = 0 at ground) for companion cat & NPCs.
 * Note: Player Lin Xiaozhan uses PlayerSpriteController exclusively.
 */
export function createPixelBillboard(
  initialTex: THREE.Texture,
  width: number,
  height: number
): PixelBillboardRig {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.translate(0, 0.5, 0);

  initialTex.magFilter = THREE.NearestFilter;
  initialTex.minFilter = THREE.NearestFilter;
  initialTex.generateMipmaps = false;

  const material = new THREE.MeshBasicMaterial({
    map: initialTex,
    alphaTest: 0.5,
    depthWrite: true,
    transparent: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(width, height, 1);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  return {
    mesh,
    material,
    geometry,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Grounded contact shadow plane with polygonOffset so it never Z-fights against wet stones.
 */
export function createAntiZFightShadow(
  tex: THREE.Texture,
  rw: number,
  rh: number,
  opacity: number
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rw, rh), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  m.renderOrder = 2;
  return m;
}

/**
 * Y-axis cylindrical billboard helper used by non-player sprites (NPCs & black cat).
 */
export function orientCylindricalBillboard(mesh: THREE.Object3D, camera: THREE.Camera): void {
  mesh.getWorldPosition(_worldPos);
  const dx = camera.position.x - _worldPos.x;
  const dz = camera.position.z - _worldPos.z;
  mesh.rotation.set(0, Math.atan2(dx, dz), 0);
}

/**
 * Loads a single-frame companion sprite URL (e.g. black cat) with automatic green-screen removal.
 */
export function loadAutoChromaSprite(
  url: string,
  onReady: (tex: THREE.CanvasTexture) => void
): () => void {
  let cancelled = false;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (cancelled) return;
    const probe = document.createElement('canvas');
    probe.width = 4; probe.height = 4;
    const pctx = probe.getContext('2d', { willReadFrequently: true });
    let isGreen = false;
    if (pctx) {
      pctx.drawImage(img, 0, 0, 4, 4);
      const px = pctx.getImageData(0, 0, 1, 1).data;
      isGreen = px[1] > 140 && px[1] - Math.max(px[0], px[2]) > 55;
    }
    const canvas = isGreen
      ? chromaKeyRegion(img, 0, 0, img.naturalWidth, img.naturalHeight)
      : (() => {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d')?.drawImage(img, 0, 0);
          return c;
        })();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    onReady(tex);
  };
  img.src = url;
  return () => { cancelled = true; img.onload = null; };
}
