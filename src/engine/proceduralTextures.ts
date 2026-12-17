import * as THREE from 'three';
import {
  MaterialTextureSet, SIN256, cachedSet, cachedTex, clamp8, createCanvas,
  createNormalMapFromHeightBuffer, makeDataTex, radialTex, releaseMaterials,
} from './proceduralTextures.utils';
import { SIGN_STYLES, drawBrickWall, drawCanalWater, drawFlagstone, drawRoofTile } from './proceduralTextures.surfaces';

export type { MaterialTextureSet };
export { createNormalMapFromHeightBuffer, releaseMaterials };

export const createBrickWallTextures = cachedSet('brick', (maxAnisotropy: number, tint: 'grey' | 'plaster' | 'templeRed' = 'grey') => drawBrickWall(maxAnisotropy, tint));
export const createFlagstoneTextures = cachedSet('flagstone', drawFlagstone);
export const createRoofTileTexture = cachedSet('roof', drawRoofTile);
export const createCanalWaterTextures = cachedSet('water', drawCanalWater);

export function createWoodTexture(maxAnisotropy: number, tone: 'dark' | 'lacquerRed' = 'dark'): THREE.Texture {
  return cachedTex(`wood:${tone}:${maxAnisotropy}`, () => {
    const s = 64, data = new Uint8Array(s * s * 4);
    let rng = tone === 'dark' ? 505 : 606;
    const [br, bg, bb] = tone === 'dark' ? [51, 34, 25] : [94, 30, 24];
    for (let y = 0; y < s; y++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const streak = ((rng >>> 24) - 128) * 0.11;
      for (let x = 0; x < s; x++) {
        const g = streak + SIN256[(y * 28 + x * 3) & 255] * 6, o = ((y << 6) + x) << 2;
        data[o] = clamp8(br + g); data[o + 1] = clamp8(bg + g * 0.65); data[o + 2] = clamp8(bb + g * 0.5); data[o + 3] = 255;
      }
    }
    return makeDataTex(data, s, s, true, maxAnisotropy);
  });
}

export function createLatticeWindowTexture(maxAnisotropy: number, warmLit = true): THREE.Texture {
  return cachedTex(`win:${warmLit ? 1 : 0}:${maxAnisotropy}`, () => {
    const s = 64, data = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const o = ((y << 6) + x) << 2;
        const bar = x < 3 || y < 3 || x >= 61 || y >= 61 || (x & 15) < 2 || (y & 15) < 2 || Math.abs(Math.abs(x - 32) + Math.abs(y - 32) - 20) < 1.5;
        if (bar) { data[o] = 36; data[o + 1] = 23; data[o + 2] = 16; }
        else {
          const d = Math.min(1, Math.hypot(x - 32, y - 32) / 36);
          data[o] = clamp8(warmLit ? 243 - d * 155 : 124 - d * 92);
          data[o + 1] = clamp8(warmLit ? 198 - d * 145 : 136 - d * 98);
          data[o + 2] = clamp8(warmLit ? 119 - d * 95 : 140 - d * 100);
        }
        data[o + 3] = 255;
      }
    }
    return makeDataTex(data, s, s, true, maxAnisotropy);
  });
}

export function createSignboardTexture(title: string, subtitle: string, style: keyof typeof SIGN_STYLES, maxAnisotropy: number): THREE.Texture {
  return cachedTex(`sign:${style}:${title}:${subtitle}`, () => {
    const [canvas, ctx] = createCanvas(512, 192);
    const st = SIGN_STYLES[style];
    ctx.fillStyle = st.bg; ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = st.border; ctx.lineWidth = st.lw; ctx.strokeRect(10, 10, 492, 172);
    if (st.double) { ctx.lineWidth = 2; ctx.strokeRect(20, 20, 472, 152); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = st.title; ctx.font = `bold ${st.tSize}px "Noto Serif SC", serif`;
    ctx.fillText(title, 256, style === 'chalkboard' ? 74 : 86);
    ctx.fillStyle = st.sub; ctx.font = `${st.sSize}px "Noto Serif SC", serif`;
    ctx.fillText(subtitle, 256, style === 'chalkboard' ? 134 : 146);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAnisotropy;
    return tex;
  });
}

export function createTalismanDecalTexture(glyphs = '镇煞封印'): THREE.Texture {
  return cachedTex(`talisman:${glyphs}`, () => {
    const [canvas, ctx] = createCanvas(128, 256);
    ctx.fillStyle = '#c94c2c'; ctx.fillRect(8, 8, 112, 240);
    ctx.strokeStyle = '#6b180e'; ctx.lineWidth = 5; ctx.strokeRect(14, 14, 100, 228);
    ctx.fillStyle = '#240907'; ctx.font = 'bold 42px "Noto Serif SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [...glyphs].forEach((ch, i) => ctx.fillText(ch, 64, 52 + i * 50));
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

export const createContactShadowTexture = () => radialTex('shadow', 64, false, (d) => { const f = Math.max(0, 1 - d / 32); return [0, 0, 0, clamp8(f * f * 188)]; });
export const createLanternHaloTexture = () => radialTex('halo', 64, false, (d) => { const f = Math.max(0, 1 - d / 32); return [255, clamp8(140 + f * 105), clamp8(80 + f * 140), clamp8(f * f * f * 235)]; });
export const createPixelSmokeTexture = () => radialTex('smoke', 16, true, (d) => [255, 255, 255, d < 5.2 ? 198 : d < 7.4 ? 86 : 0]);
export const createRainRippleTexture = () => radialTex('ripple', 32, true, (d) => [220, 236, 245, Math.abs(d - 12) < 1.3 ? 216 : Math.abs(d - 7) < 0.9 ? 90 : 0]);
