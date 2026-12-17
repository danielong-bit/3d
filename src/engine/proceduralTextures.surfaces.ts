import {
  MaterialTextureSet, SIN256, clamp8, createNormalMapFromHeightBuffer, makeDataTex, packGray, packRGBA,
} from './proceduralTextures.utils';

export const SIGN_STYLES = {
  goldBlack: { bg: '#19130f', border: '#b9904c', title: '#e5bc73', sub: '#a88a58', tSize: 74, sSize: 24, lw: 8, double: true },
  whiteFuneral: { bg: '#d7d3c8', border: '#252629', title: '#1b1d20', sub: '#474a4f', tSize: 72, sSize: 22, lw: 8, double: false },
  crimsonTemple: { bg: '#5c1712', border: '#d7a84f', title: '#f2cc74', sub: '#d9b574', tSize: 76, sSize: 24, lw: 10, double: false },
  chalkboard: { bg: '#222624', border: '#5a402a', title: '#e2dfd5', sub: '#d49d8c', tSize: 46, sSize: 26, lw: 12, double: false },
} as const;

export function drawBrickWall(aniso: number, tint: 'grey' | 'plaster' | 'templeRed'): MaterialTextureSet {
  const s = 64, col = new Uint8Array(16384), bmp = new Uint8Array(16384), hgt = new Uint8Array(4096);
  const col32 = new Uint32Array(col.buffer), bmp32 = new Uint32Array(bmp.buffer);
  let rng = tint === 'grey' ? 101 : tint === 'plaster' ? 202 : 303;

  if (tint === 'plaster') {
    for (let y = 0; y < s; y++) {
      const damp = y > 40 ? ((y - 40) / 24) * 0.52 : 0, keep = 1 - damp, row = y << 6, y7 = y * 7;
      for (let x = 0; x < s; x++) {
        rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
        const i = row + x;
        const n = (((rng >>> 24) - 128) * 0.086) + SIN256[(x * 11 + y7) & 255] * 8;
        const base = 198 + n, hv = clamp8(128 + n * 1.4);
        col32[i] = packRGBA(clamp8(base * keep + 46 * damp), clamp8((base - 4) * keep + 54 * damp), clamp8((base - 14) * keep + 42 * damp));
        hgt[i] = hv; bmp32[i] = packGray(hv);
      }
    }
    for (let c = 0; c < 4; c++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0; let cx = (rng >>> 24) & 63;
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0; let cy = (rng >>> 24) & 63;
      for (let k = 0; k < 18; k++) {
        const i = ((cy & 63) << 6) + (cx & 63), o = i << 2;
        col[o] = (col[o] * 0.55) | 0; col[o + 1] = (col[o + 1] * 0.55) | 0; col[o + 2] = (col[o + 2] * 0.52) | 0;
        hgt[i] = 36; bmp32[i] = 0xff242424;
        rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
        cx += (rng >>> 24) & 1 ? 1 : -1; cy += 1;
      }
    }
  } else if (tint === 'templeRed') {
    // Weathered desaturated ancient temple cinnabar plaster (#6e2c26) with flaking lime patches, eave rain soot & mossy base
    for (let y = 0; y < s; y++) {
      const topSoot = y < 14 ? ((14 - y) / 14) * 0.42 : 0;
      const botMoss = y > 46 ? ((y - 46) / 18) * 0.54 : 0;
      const row = y << 6, y9 = y * 9;
      for (let x = 0; x < s; x++) {
        rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
        const i = row + x;
        const grain = ((rng >>> 24) - 128) * 0.085;
        const patch = SIN256[(x * 7 + y9) & 255] * 0.5 + SIN256[(x * 13 - y * 5) & 255] * 0.5;
        const flake = patch > 0.62 ? (patch - 0.62) * 1.15 : 0;
        const streak = SIN256[(x * 19 + (y >> 2)) & 255] > 0.55 ? 0.14 : 0;
        let r = 108 + grain + patch * 10 - streak * 24;
        let g = 44 + grain * 0.55 + patch * 6 - streak * 10;
        let b = 38 + grain * 0.5 + patch * 5 - streak * 8;
        // Exposed pale aged lime-ochre under-plaster on weathered flakes
        r = r * (1 - flake) + 122 * flake; g = g * (1 - flake) + 104 * flake; b = b * (1 - flake) + 88 * flake;
        // Eave drip soot darkening near top & damp olive moss near plinth base
        r = r * (1 - topSoot) + 28 * topSoot; g = g * (1 - topSoot) + 24 * topSoot; b = b * (1 - topSoot) + 22 * topSoot;
        r = r * (1 - botMoss) + 46 * botMoss; g = g * (1 - botMoss) + 52 * botMoss; b = b * (1 - botMoss) + 40 * botMoss;
        col32[i] = packRGBA(clamp8(r), clamp8(g), clamp8(b));
        const hv = clamp8(136 + grain * 1.3 - flake * 46 - streak * 16);
        hgt[i] = hv; bmp32[i] = packGray(hv);
      }
    }
    for (let c = 0; c < 5; c++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0; let cx = (rng >>> 24) & 63;
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0; let cy = (rng >>> 24) & 63;
      for (let k = 0; k < 20; k++) {
        const i = ((cy & 63) << 6) + (cx & 63), o = i << 2;
        col[o] = (col[o] * 0.52) | 0; col[o + 1] = (col[o + 1] * 0.52) | 0; col[o + 2] = (col[o + 2] * 0.5) | 0;
        hgt[i] = 34; bmp32[i] = 0xff222222;
        rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
        cx += (rng >>> 24) & 1 ? 1 : -1; cy += 1;
      }
    }
  } else {
    const brickTone = new Float32Array(48);
    for (let i = 0; i < 48; i++) { rng = (Math.imul(rng, 1664525) + 1013904223) | 0; brickTone[i] = (rng >>> 24) * (1 / 255); }
    const mortarCol = packRGBA(40, 46, 48);
    const mortarBmp = packGray(32);
    for (let y = 0; y < s; y++) {
      const row = y >> 3, ly = y & 7, off = (row & 1) << 3, yRow = y << 6, bRow = row << 2;
      const damp = y > 36 ? ((y - 36) / 28) * 0.38 : 0, keep = 1 - damp;
      if (ly === 0) {
        col32.fill(mortarCol, yRow, yRow + s);
        bmp32.fill(mortarBmp, yRow, yRow + s);
        hgt.fill(32, yRow, yRow + s);
        continue;
      }
      for (let x = 0; x < s; x++) {
        const sx = (x + off) & 63, i = yRow + x;
        if ((sx & 15) === 0) {
          col32[i] = mortarCol; hgt[i] = 32; bmp32[i] = mortarBmp;
        } else {
          rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
          const v = brickTone[bRow + (sx >> 4)], speck = ((rng >>> 24) - 128) * 0.055;
          const b = 70 + v * 32 + speck;
          col32[i] = packRGBA(clamp8((b - 2) * keep + 44 * damp), clamp8(b * keep + 58 * damp), clamp8((b + 5) * keep + 40 * damp));
          const hv = clamp8(158 + v * 72 + speck);
          hgt[i] = hv; bmp32[i] = packGray(hv);
        }
      }
    }
  }
  return {
    map: makeDataTex(col, s, s, true, aniso),
    bumpMap: makeDataTex(bmp, s, s, false, aniso),
    normalMap: createNormalMapFromHeightBuffer(hgt, s, s, tint === 'grey' ? 2.4 : 1.7, aniso),
  };
}

export function drawFlagstone(aniso: number): MaterialTextureSet {
  const s = 64, col = new Uint8Array(16384), bmp = new Uint8Array(16384), rgh = new Uint8Array(16384), hgt = new Uint8Array(4096);
  const col32 = new Uint32Array(col.buffer), bmp32 = new Uint32Array(bmp.buffer), rgh32 = new Uint32Array(rgh.buffer);
  let rng = 404;
  // 8 courses of finer weathered blue-stone flagstones with per-stone tint & mossy joints
  const rowCell = new Uint8Array(512), stoneTone = new Float32Array(128), stoneWarm = new Float32Array(128);
  for (let r = 0; r < 8; r++) {
    let x = 0, id = 0;
    while (x < s) {
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
      const w = Math.min(s - x, 8 + (((rng >>> 24) * 9) >> 8));
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
      stoneTone[(r << 4) + id] = (rng >>> 24) * (1 / 255);
      rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
      stoneWarm[(r << 4) + id] = ((rng >>> 24) - 128) * 0.06;
      for (let k = 0; k < w; k++) rowCell[(r << 6) + x + k] = k === 0 ? 255 : id;
      x += w; id++;
    }
  }
  const seamBmp = packGray(24), seamRgh = packGray(242);
  for (let y = 0; y < s; y++) {
    const r = y >> 3, ly = y & 7, rowOff = r << 6, yRow = y << 6, y24 = y * 24 + ((SIN256[(y * 18) & 255] * 102) | 0);
    const rTone = r << 4;
    for (let x = 0; x < s; x++) {
      const i = yRow + x, cid = rowCell[rowOff + x];
      const nearEdge = ly === 0 || cid === 255;
      if (nearEdge) {
        const moss = SIN256[(x * 17 + y * 13) & 255] > 0.15;
        col32[i] = moss ? packRGBA(30, 42, 32) : packRGBA(36, 38, 36);
        hgt[i] = 24; bmp32[i] = seamBmp; rgh32[i] = seamRgh;
      } else {
        rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
        const n = ((rng >>> 24) - 128) * 0.08, vein = SIN256[(x * 22 + y24) & 255] * 5.5;
        const v = stoneTone[rTone + cid], wm = stoneWarm[rTone + cid];
        const chip = (ly === 1 || ly === 7) && (rng & 7) === 0 ? -14 : 0;
        const base = 60 + v * 34 + n + vein + chip;
        col32[i] = packRGBA(clamp8(base - 3 + wm), clamp8(base + 1), clamp8(base + 6 - wm * 0.6));
        const hv = clamp8(168 + v * 56 + n * 0.8 + chip * 2);
        // High matte roughness (198..248) eliminates glossy plastic glare under direct sun
        const rv = clamp8(198 + v * 46 + vein * 2);
        hgt[i] = hv; bmp32[i] = packGray(hv); rgh32[i] = packGray(rv);
      }
    }
  }
  return {
    map: makeDataTex(col, s, s, true, aniso),
    bumpMap: makeDataTex(bmp, s, s, false, aniso),
    roughnessMap: makeDataTex(rgh, s, s, false, aniso),
    normalMap: createNormalMapFromHeightBuffer(hgt, s, s, 2.3, aniso),
  };
}

const RIDGE8 = Float32Array.from({ length: 8 }, (_, x) => Math.sin((x / 8) * Math.PI));
const ROOF_ROW_COL = new Uint32Array(8), ROOF_ROW_SEAM = new Uint32Array(8);
const ROOF_ROW_BMP = new Uint32Array(8), ROOF_ROW_HGT = new Uint8Array(8);
for (let x = 0; x < 8; x++) {
  const ridge = RIDGE8[x];
  ROOF_ROW_COL[x] = packRGBA(clamp8(24 + ridge * 28), clamp8(28 + ridge * 32), clamp8(34 + ridge * 36));
  ROOF_ROW_SEAM[x] = packRGBA(clamp8((24 + ridge * 28) * 0.42), clamp8((28 + ridge * 32) * 0.42), clamp8((34 + ridge * 36) * 0.42));
  const hv = clamp8(38 + ridge * 200);
  ROOF_ROW_HGT[x] = hv; ROOF_ROW_BMP[x] = packGray(hv);
}

export function drawRoofTile(aniso: number): MaterialTextureSet {
  const s = 64, col = new Uint8Array(16384), bmp = new Uint8Array(16384), hgt = new Uint8Array(4096);
  const col32 = new Uint32Array(col.buffer), bmp32 = new Uint32Array(bmp.buffer);
  const seamBmp = packGray(22);
  for (let y = 0; y < s; y++) {
    const yRow = y << 6, seam = (y & 7) === 0;
    if (seam) {
      for (let x = 0; x < s; x++) col32[yRow + x] = ROOF_ROW_SEAM[x & 7];
      bmp32.fill(seamBmp, yRow, yRow + s); hgt.fill(22, yRow, yRow + s);
    } else {
      for (let x = 0; x < s; x++) {
        const k = x & 7;
        col32[yRow + x] = ROOF_ROW_COL[k]; bmp32[yRow + x] = ROOF_ROW_BMP[k]; hgt[yRow + x] = ROOF_ROW_HGT[k];
      }
    }
  }
  return {
    map: makeDataTex(col, s, s, true, aniso),
    bumpMap: makeDataTex(bmp, s, s, false, aniso),
    normalMap: createNormalMapFromHeightBuffer(hgt, s, s, 2.6, aniso),
  };
}

export function drawCanalWater(aniso: number): MaterialTextureSet {
  const s = 64, col = new Uint8Array(16384), bmp = new Uint8Array(16384), hgt = new Uint8Array(4096);
  const col32 = new Uint32Array(col.buffer), bmp32 = new Uint32Array(bmp.buffer);
  col32.fill(packRGBA(19, 38, 46)); bmp32.fill(packGray(116)); hgt.fill(116);
  let rng = 909;
  const crestCol = packRGBA(54, 94, 104), troughCol = packRGBA(11, 22, 28);
  const crestBmp = packGray(200), troughBmp = packGray(58);
  for (let k = 0; k < 68; k++) {
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const wx = (rng >>> 24) & 63;
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const wy = ((rng >>> 24) & 63) << 6;
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const ww = 4 + (((rng >>> 24) * 10) >> 8);
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const crest = (rng >>> 24) > 107;
    const c = crest ? crestCol : troughCol, b = crest ? crestBmp : troughBmp, hv = crest ? 200 : 58;
    for (let dx = 0; dx < ww; dx++) { const i = wy + ((wx + dx) & 63); col32[i] = c; hgt[i] = hv; bmp32[i] = b; }
  }
  const glintCol = packRGBA(128, 166, 172), glintBmp = packGray(240);
  for (let g = 0; g < 20; g++) {
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const gx = (rng >>> 24) & 63;
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0; const gy = ((rng >>> 24) & 63) << 6;
    for (let dx = 0; dx < 3; dx++) { const i = gy + ((gx + dx) & 63); col32[i] = glintCol; hgt[i] = 240; bmp32[i] = glintBmp; }
  }
  return {
    map: makeDataTex(col, s, s, true, aniso, true),
    bumpMap: makeDataTex(bmp, s, s, false, aniso),
    normalMap: createNormalMapFromHeightBuffer(hgt, s, s, 2.2, aniso),
  };
}
