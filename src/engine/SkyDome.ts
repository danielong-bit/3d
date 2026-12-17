import * as THREE from 'three';

export type SkyMode = 'sunny' | 'rain' | 'spirit';

export const DEFAULT_SKY_URLS: Record<SkyMode, string> = {
  sunny: '/assets/aistudio/image_1125da00.png',
  rain: '/assets/aistudio/image_262760e2.png',
  spirit: '/assets/aistudio/image_922a1e5d.png',
};

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  update: (delta: number, rain: boolean, spirit: boolean, ash: boolean) => void;
  setCustomTexture: (mode: SkyMode, url: string) => void;
  dispose: () => void;
}

/**
 * High-resolution Chinese ink-wash procedural sky fallback so frame 0 never shows
 * a flat grey void before panoramic PNGs finish decoding.
 */
function createProceduralSkyTexture(mode: SkyMode): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (mode === 'sunny') {
      // Silent Hill / Paper Bride pale eerie overcast dread
      grad.addColorStop(0.0, '#3a4448');
      grad.addColorStop(0.32, '#586468');
      grad.addColorStop(0.55, '#7c8686');
      grad.addColorStop(1.0, '#6a7476');
    } else if (mode === 'rain') {
      // Freezing midnight ink-blue mist
      grad.addColorStop(0.0, '#04080d');
      grad.addColorStop(0.35, '#0a141c');
      grad.addColorStop(0.60, '#12202b');
      grad.addColorStop(1.0, '#0b141a');
    } else {
      grad.addColorStop(0.0, '#080204');
      grad.addColorStop(0.32, '#22080d');
      grad.addColorStop(0.56, '#481318');
      grad.addColorStop(1.0, '#140407');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Painterly ink-wash cloud layers
    const cloudColor = mode === 'sunny' ? 'rgba(255,232,198,0.22)' : mode === 'rain' ? 'rgba(22,36,44,0.32)' : 'rgba(138,32,38,0.26)';
    ctx.fillStyle = cloudColor;
    for (let i = 0; i < 42; i++) {
      const cx = (i * 97 + 43) % 1024;
      const cy = 95 + ((i * 53) % 165);
      const rx = 55 + ((i * 31) % 95);
      const ry = 16 + ((i * 19) % 28);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (mode === 'spirit') {
      // Pale eerie crescent moon
      ctx.fillStyle = '#e7ecd8';
      ctx.beginPath(); ctx.arc(540, 150, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140609';
      ctx.beginPath(); ctx.arc(529, 145, 24, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'sunny') {
      const sunG = ctx.createRadialGradient(512, 260, 8, 512, 260, 140);
      sunG.addColorStop(0, 'rgba(255,248,220,0.75)');
      sunG.addColorStop(1, 'rgba(255,210,145,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(340, 110, 344, 300);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Full 360° panoramic SkyDome (radius 260m, BackSide, fog: false) supporting sunny,
 * rain, and spirit-vision equirectangular artworks + live F9 hot-swap.
 */
export function createSkyDome(): SkyDomeHandle {
  const geo = new THREE.SphereGeometry(122, 32, 16);
  const fallbacks: Record<SkyMode, THREE.Texture> = {
    sunny: createProceduralSkyTexture('sunny'),
    rain: createProceduralSkyTexture('rain'),
    spirit: createProceduralSkyTexture('spirit'),
  };
  const active: Record<SkyMode, THREE.Texture> = { ...fallbacks };
  const customTextures = new Set<THREE.Texture>();
  let disposed = false;
  let activeMode: SkyMode = 'rain';

  const mat = new THREE.MeshBasicMaterial({
    map: active.rain,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -6, 0);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  const loader = new THREE.TextureLoader();
  const loadSky = (mode: SkyMode, url: string) => {
    if (!url) {
      active[mode] = fallbacks[mode];
      if (activeMode === mode) { mat.map = active[mode]; mat.needsUpdate = true; }
      return;
    }
    loader.load(
      url,
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        customTextures.add(tex);
        active[mode] = tex;
        if (activeMode === mode) { mat.map = tex; mat.needsUpdate = true; }
      },
      undefined,
      () => { /* Keep procedural ink-wash sky fallback if external URL unavailable */ }
    );
  };

  loadSky('sunny', DEFAULT_SKY_URLS.sunny);
  loadSky('rain', DEFAULT_SKY_URLS.rain);
  loadSky('spirit', DEFAULT_SKY_URLS.spirit);

  const _tint = new THREE.Color();

  return {
    mesh,
    update(delta, rain, spirit, ash) {
      const nextMode: SkyMode = spirit ? 'spirit' : rain || ash ? 'rain' : 'sunny';
      if (nextMode !== activeMode) {
        activeMode = nextMode;
        mat.map = active[nextMode];
        mat.needsUpdate = true;
      }
      _tint.setHex(spirit ? 0x6b2028 : ash ? 0x3a3236 : rain ? 0x243440 : 0x7b8587);
      mat.color.lerp(_tint, 0.08);
      mesh.rotation.y += delta * (spirit ? 0.006 : 0.0022);
    },
    setCustomTexture(mode, url) {
      loadSky(mode, url || DEFAULT_SKY_URLS[mode]);
    },
    dispose() {
      disposed = true;
      geo.dispose();
      mat.dispose();
      Object.values(fallbacks).forEach((t) => t.dispose());
      customTextures.forEach((t) => t.dispose());
      customTextures.clear();
    },
  };
}
