import * as THREE from 'three';
import { chromaKeyAndDespill } from './spriteProjection.utils';

export type HorizonLayer = 'horizon_town' | 'horizon_mountains';

export const DEFAULT_HORIZON_URLS: Record<HorizonLayer, string> = {
  horizon_town: '/assets/aistudio/image_44b080bc.png',
  horizon_mountains: '/assets/aistudio/image_607deab8.png',
};

export interface HorizonBackdropHandle {
  group: THREE.Group;
  update: (rain: boolean, spirit: boolean, ash: boolean) => void;
  setCustomTexture: (layer: HorizonLayer, url: string) => void;
  dispose: () => void;
}

function createProceduralHorizonTexture(layer: HorizonLayer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 256);
    if (layer === 'horizon_mountains') {
      // Layered ink-wash misty distant peaks
      const layers: Array<[string, number, number, number]> = [
        ['rgba(68,88,98,0.58)', 118, 42, 0.011],
        ['rgba(44,62,72,0.82)', 152, 34, 0.018],
        ['rgba(28,42,50,0.96)', 186, 26, 0.025],
      ];
      for (const [col, base, amp, freq] of layers) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 256);
        for (let x = 0; x <= 1024; x += 8) {
          const ang = (x / 1024) * Math.PI * 2;
          const y = base - Math.sin(ang * 4 + freq * 90) * amp - Math.cos(ang * 9 + freq * 200) * (amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(1024, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Distant Jiangnan ink-wash roofs, pagodas, and warm lantern windows
      ctx.fillStyle = '#253138';
      ctx.fillRect(0, 198, 1024, 58);
      for (let i = 0; i < 32; i++) {
        const x = i * 32;
        const h = 44 + ((i * 29) % 38);
        ctx.fillStyle = i % 3 === 0 ? '#303c42' : '#232e35';
        ctx.fillRect(x + 2, 256 - h, 28, h);
        // Upcurved dark tile roof silhouette
        ctx.fillStyle = '#182128';
        ctx.beginPath();
        ctx.moveTo(x - 3, 256 - h + 3);
        ctx.lineTo(x + 16, 256 - h - 14);
        ctx.lineTo(x + 35, 256 - h + 3);
        ctx.closePath();
        ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(246,198,118,0.72)';
          ctx.fillRect(x + 12, 256 - h + 12, 5, 7);
        }
      }
      // 3 distant multi-tiered pagoda silhouettes
      for (const px of [180, 560, 860]) {
        ctx.fillStyle = '#1d262e';
        for (let t = 0; t < 5; t++) {
          const w = 34 - t * 4;
          const y = 175 - t * 18;
          ctx.fillRect(px - w * 0.35, y, w * 0.7, 16);
          ctx.beginPath();
          ctx.moveTo(px - w * 0.72, y + 4);
          ctx.lineTo(px, y - 7);
          ctx.lineTo(px + w * 0.72, y + 4);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    // Soft bottom mist blend
    const mist = ctx.createLinearGradient(0, 210, 0, 256);
    mist.addColorStop(0, 'rgba(30,44,52,0)');
    mist.addColorStop(1, 'rgba(34,48,56,0.92)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 210, 1024, 46);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads a panorama backdrop image and automatically strips #00FF00 green-screen sky
 * when detected at top edge, so the 360° SkyDome shines cleanly behind the scroll.
 */
function loadKeyedHorizonTexture(
  url: string,
  repeatX: number,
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
    let hasGreenSky = false;
    if (pctx) {
      pctx.drawImage(img, 0, 0, 4, 4);
      const px = pctx.getImageData(0, 0, 1, 1).data;
      hasGreenSky = px[1] > 140 && px[1] - Math.max(px[0], px[2]) > 50;
    }
    const canvas = hasGreenSky
      ? chromaKeyAndDespill(img)
      : (() => {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d')?.drawImage(img, 0, 0);
          return c;
        })();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX, 1);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    onReady(tex);
  };
  img.src = url;
  return () => { cancelled = true; img.onload = null; };
}

/**
 * Builds dual concentric 360° open-ended panoramic scroll rings outside the town air wall:
 * - Inner ring (R = 135m): Jiangnan black-tile roofs, pagodas & arched bridges
 * - Outer ring (R = 195m): Layered misty cyan-ink mountains
 */
export function createHorizonBackdropRings(): HorizonBackdropHandle {
  const group = new THREE.Group();
  const fallbacks: Record<HorizonLayer, THREE.Texture> = {
    horizon_town: createProceduralHorizonTexture('horizon_town'),
    horizon_mountains: createProceduralHorizonTexture('horizon_mountains'),
  };
  fallbacks.horizon_town.repeat.set(2, 1);
  fallbacks.horizon_mountains.repeat.set(2, 1);

  const townGeo = new THREE.CylinderGeometry(84, 84, 38, 48, 1, true);
  const mtnGeo = new THREE.CylinderGeometry(106, 106, 54, 48, 1, true);

  const townMat = new THREE.MeshBasicMaterial({
    map: fallbacks.horizon_town, side: THREE.BackSide, transparent: true, alphaTest: 0.08,
    depthWrite: false, fog: false, toneMapped: false,
  });
  const mtnMat = new THREE.MeshBasicMaterial({
    map: fallbacks.horizon_mountains, side: THREE.BackSide, transparent: true, alphaTest: 0.08,
    depthWrite: false, fog: false, toneMapped: false,
  });

  const townMesh = new THREE.Mesh(townGeo, townMat);
  townMesh.position.set(0, 14, 0);
  townMesh.renderOrder = -4;

  const mtnMesh = new THREE.Mesh(mtnGeo, mtnMat);
  mtnMesh.position.set(0, 22, 0);
  mtnMesh.renderOrder = -6;

  group.add(mtnMesh, townMesh);

  let disposed = false;
  const cancels: Partial<Record<HorizonLayer, () => void>> = {};
  const loadedTex: Partial<Record<HorizonLayer, THREE.Texture>> = {};

  const applyLayer = (layer: HorizonLayer, url: string) => {
    cancels[layer]?.();
    const mat = layer === 'horizon_town' ? townMat : mtnMat;
    if (!url) {
      mat.map = fallbacks[layer];
      mat.needsUpdate = true;
      return;
    }
    cancels[layer] = loadKeyedHorizonTexture(url, 2, (tex) => {
      if (disposed) { tex.dispose(); return; }
      loadedTex[layer]?.dispose();
      loadedTex[layer] = tex;
      mat.map = tex;
      mat.needsUpdate = true;
    });
  };

  applyLayer('horizon_town', DEFAULT_HORIZON_URLS.horizon_town);
  applyLayer('horizon_mountains', DEFAULT_HORIZON_URLS.horizon_mountains);

  const _townTint = new THREE.Color();
  const _mtnTint = new THREE.Color();

  return {
    group,
    update(rain, spirit, ash) {
      _townTint.setHex(spirit ? 0x3b1218 : ash ? 0x2a2428 : rain ? 0x1a2a36 : 0x5d676a);
      _mtnTint.setHex(spirit ? 0x2c0d12 : ash ? 0x221d20 : rain ? 0x13202a : 0x525c5f);
      townMat.color.lerp(_townTint, 0.08);
      mtnMat.color.lerp(_mtnTint, 0.08);
    },
    setCustomTexture(layer, url) {
      applyLayer(layer, url || DEFAULT_HORIZON_URLS[layer]);
    },
    dispose() {
      disposed = true;
      Object.values(cancels).forEach((fn) => fn?.());
      Object.values(loadedTex).forEach((t) => t?.dispose());
      Object.values(fallbacks).forEach((t) => t.dispose());
      townGeo.dispose(); mtnGeo.dispose();
      townMat.dispose(); mtnMat.dispose();
    },
  };
}
