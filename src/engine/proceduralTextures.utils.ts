import * as THREE from 'three';

export interface MaterialTextureSet {
  map: THREE.Texture;
  bumpMap?: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
}

export const clamp8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
export const packRGBA = (r: number, g: number, b: number) => 0xff000000 | (b << 16) | (g << 8) | r;
export const packGray = (v: number) => 0xff000000 | (v << 16) | (v << 8) | v;

export const SIN256 = new Float32Array(256);
for (let i = 0; i < 256; i++) SIN256[i] = Math.sin((i / 256) * Math.PI * 2);

export function makeDataTex(data: Uint8Array, w: number, h: number, srgb: boolean, aniso: number, nearest = false): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = !nearest;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  t.userData.shared = true;
  return t;
}

/** Fast power-of-2 bitwise-wrapped Sobel normal map synthesis directly from height buffer. */
export function createNormalMapFromHeightBuffer(height: Uint8Array, w: number, h: number, strength: number, aniso: number): THREE.DataTexture {
  const out = new Uint8Array(w * h * 4);
  const out32 = new Uint32Array(out.buffer);
  const mx = w - 1, my = h - 1, scale = strength / 255;
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1) & my) * w, yc = y * w, yp = ((y + 1) & my) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1) & mx, xp = (x + 1) & mx;
      const dxi = height[ym + xp] + (height[yc + xp] << 1) + height[yp + xp] - height[ym + xm] - (height[yc + xm] << 1) - height[yp + xm];
      const dyi = height[yp + xm] + (height[yp + x] << 1) + height[yp + xp] - height[ym + xm] - (height[ym + x] << 1) - height[ym + xp];
      if ((dxi | dyi) === 0) {
        out32[yc + x] = 0xffff8080;
        continue;
      }
      const dx = dxi * scale, dy = dyi * scale;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const r = ((-dx * inv * 0.5 + 0.5) * 255 + 0.5) | 0;
      const g = ((-dy * inv * 0.5 + 0.5) * 255 + 0.5) | 0;
      const b = ((inv * 0.5 + 0.5) * 255 + 0.5) | 0;
      out32[yc + x] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }
  return makeDataTex(out, w, h, false, aniso);
}

export function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

// Shared source cache: cloneView returns independent UV-transform wrappers over the same GPU buffer (fixes CE #1)
const sharedSets = new Map<string, MaterialTextureSet>();
const sharedSingleTex = new Map<string, THREE.Texture>();

export function cloneView<T extends THREE.Texture>(base: T): T {
  const v = base.clone() as T;
  v.repeat.set(1, 1);
  v.offset.set(0, 0);
  v.needsUpdate = true;
  v.userData.shared = true;
  return v;
}

export function cachedSet<T extends unknown[]>(prefix: string, draw: (...args: T) => MaterialTextureSet) {
  return (...args: T): MaterialTextureSet => {
    const key = prefix + ':' + args.join('|');
    let base = sharedSets.get(key);
    if (!base) { base = draw(...args); sharedSets.set(key, base); }
    return {
      map: cloneView(base.map),
      bumpMap: base.bumpMap ? cloneView(base.bumpMap) : undefined,
      normalMap: base.normalMap ? cloneView(base.normalMap) : undefined,
      roughnessMap: base.roughnessMap ? cloneView(base.roughnessMap) : undefined,
    };
  };
}

export function cachedTex(key: string, build: () => THREE.Texture): THREE.Texture {
  let base = sharedSingleTex.get(key);
  if (!base) { base = build(); base.userData.shared = true; sharedSingleTex.set(key, base); }
  return cloneView(base);
}

export function radialTex(key: string, s: number, nearest: boolean, colorAt: (d: number) => [number, number, number, number]): THREE.Texture {
  return cachedTex(key, () => {
    const data = new Uint8Array(s * s * 4), half = s * 0.5;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const [r, g, b, a] = colorAt(Math.hypot(x + 0.5 - half, y + 0.5 - half));
        const o = (y * s + x) << 2;
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = a;
      }
    }
    return makeDataTex(data, s, s, true, 1, nearest);
  });
}

export function releaseMaterials(): void {
  for (const set of sharedSets.values()) for (const tex of Object.values(set)) tex?.dispose();
  sharedSets.clear();
  for (const tex of sharedSingleTex.values()) tex.dispose();
  sharedSingleTex.clear();
}
