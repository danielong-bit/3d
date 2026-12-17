import * as THREE from 'three';

let aoTextureCache: THREE.CanvasTexture | null = null;
let puddleTextureCache: THREE.CanvasTexture | null = null;
let mossTextureCache: THREE.CanvasTexture | null = null;
let mossyEarthCache: THREE.CanvasTexture | null = null;
let warmGlowCache: THREE.CanvasTexture | null = null;
const bannerTexCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  return tex;
}

/** Soft dark ambient-occlusion contact skirt texture placed under building & wall bases. */
export function getGroundAoTexture(): THREE.CanvasTexture {
  if (aoTextureCache) return aoTextureCache;
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
  g.addColorStop(0, 'rgba(8,10,12,0.68)');
  g.addColorStop(0.66, 'rgba(10,12,14,0.38)');
  g.addColorStop(1, 'rgba(10,12,14,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  aoTextureCache = finalizeTex(c, false);
  return aoTextureCache;
}

/** Irregular organic rain puddle alpha/sheen texture. */
export function getPuddleTexture(): THREE.CanvasTexture {
  if (puddleTextureCache) return puddleTextureCache;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  for (const [x, y, rx, ry] of [[64, 64, 44, 28], [46, 58, 28, 20], [84, 70, 26, 18], [58, 76, 24, 15]] as const) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, rx);
    g.addColorStop(0, 'rgba(128,160,178,0.72)');
    g.addColorStop(0.75, 'rgba(90,122,138,0.44)');
    g.addColorStop(1, 'rgba(72,102,116,0)');
    ctx.fillStyle = g; ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  puddleTextureCache = finalizeTex(c, true);
  return puddleTextureCache;
}

/** Damp wall-corner moss & fallen autumn leaves decal texture. */
export function getMossLeafTexture(): THREE.CanvasTexture {
  if (mossTextureCache) return mossTextureCache;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i++) {
    const x = 22 + ((i * 47) % 84), y = 24 + ((i * 29) % 80), r = 10 + (i % 14);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(46,66,40,0.62)' : 'rgba(36,52,32,0.5)');
    g.addColorStop(1, 'rgba(36,52,32,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 16; i++) {
    const lx = 18 + ((i * 53) % 92), ly = 18 + ((i * 37) % 92);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138,88,42,0.82)' : 'rgba(108,64,34,0.75)';
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(i * 0.7);
    ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  mossTextureCache = finalizeTex(c, true);
  return mossTextureCache;
}

/** Rich dark mossy gravel-earth ground texture eliminating pale beige flat slabs. */
export function getMossyEarthTexture(): THREE.CanvasTexture {
  if (mossyEarthCache) return mossyEarthCache;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3b3930';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 190; i++) {
    const x = (i * 73) % 256, y = (i * 47) % 256, r = 6 + (i % 18);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(42,56,36,0.38)' : i % 2 === 0 ? 'rgba(64,58,46,0.3)' : 'rgba(28,27,23,0.36)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 420; i++) {
    const x = (i * 97 + 13) % 256, y = (i * 59 + 7) % 256;
    ctx.fillStyle = i % 5 === 0 ? '#655f52' : i % 3 === 0 ? '#272621' : '#4b463c';
    ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i + 1) % 2));
  }
  mossyEarthCache = finalizeTex(c, true);
  mossyEarthCache.wrapS = mossyEarthCache.wrapT = THREE.RepeatWrapping;
  return mossyEarthCache;
}

/** Soft warm amber radial light pool cast from lit shop doors & windows onto flagstones. */
export function getWarmDoorGlowTexture(): THREE.CanvasTexture {
  if (warmGlowCache) return warmGlowCache;
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,186,92,0.62)');
  g.addColorStop(0.45, 'rgba(235,142,56,0.3)');
  g.addColorStop(1, 'rgba(220,115,38,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  warmGlowCache = finalizeTex(c, true);
  return warmGlowCache;
}

/** Weathered vertical Republican-era cloth shop banner with antique seal-script character. */
export function getShopBannerTexture(char: string, bgHex: string): THREE.CanvasTexture {
  const key = `${char}:${bgHex}`;
  const hit = bannerTexCache.get(key);
  if (hit) return hit;
  const [c, ctx] = makeCanvas(96, 224);
  ctx.clearRect(0, 0, 96, 224);
  ctx.fillStyle = bgHex; ctx.fillRect(6, 4, 84, 198);
  for (let i = 0; i < 4; i++) ctx.fillRect(8 + i * 21, 200, 15, 18 - (i % 2) * 5);
  ctx.strokeStyle = 'rgba(235,214,170,0.68)'; ctx.lineWidth = 4; ctx.strokeRect(12, 12, 72, 180);
  ctx.fillStyle = 'rgba(18,12,10,0.22)';
  for (let y = 16; y < 204; y += 8) ctx.fillRect(6, y, 84, 2);
  ctx.fillStyle = '#efe0be'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = char.length > 1 ? 'bold 38px "Songti SC","Noto Serif SC",serif' : 'bold 54px "Songti SC","Noto Serif SC",serif';
  if (char.length > 1) { ctx.fillText(char[0], 48, 72); ctx.fillText(char[1], 48, 134); }
  else ctx.fillText(char, 48, 102);
  const tex = finalizeTex(c, true);
  bannerTexCache.set(key, tex);
  return tex;
}
