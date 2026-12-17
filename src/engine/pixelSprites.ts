import * as THREE from 'three';

export type SpriteDirection = 'front' | 'back' | 'left' | 'right';
export type CoreNpcArchetype = 'noodle_chef' | 'watchman' | 'doctor' | 'paper_boss' | 'school_pair' | 'boatman' | 'monk';
export interface CharacterSpriteFrames { front: THREE.CanvasTexture[]; back: THREE.CanvasTexture[]; left: THREE.CanvasTexture[]; right: THREE.CanvasTexture[]; dispose: () => void; }
export interface CatSpriteFrames { left: THREE.CanvasTexture[]; right: THREE.CanvasTexture[]; alertLeft: THREE.CanvasTexture; alertRight: THREE.CanvasTexture; dispose: () => void; }
export interface NpcSpritePair { surface: THREE.CanvasTexture; spirit: THREE.CanvasTexture; dispose: () => void; }
export interface ThreeStateNpcSprites { stage0: THREE.CanvasTexture; stage1: THREE.CanvasTexture; stage2: THREE.CanvasTexture; dispose: () => void; }

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function makePixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

type Rect = [number, number, number, number, string];
const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const drawRects = (ctx: CanvasRenderingContext2D, list: Rect[]) => {
  for (const [x, y, w, h, c] of list) px(ctx, x, y, w, h, c);
};

/** Legacy compatibility fallback (authoritative Lin uses 12-frame normalized sheet). */
export function createLinXiaozhanSprites(): CharacterSpriteFrames {
  const dirs: SpriteDirection[] = ['front', 'back', 'left', 'right'];
  const mk = () => { const [c, ctx] = makeCanvas(32, 48); px(ctx, 12, 8, 8, 38, '#263957'); return makePixelTexture(c); };
  const frames = Object.fromEntries(dirs.map((d) => [d, [0, 1, 2, 3].map(mk)])) as Record<SpriteDirection, THREE.CanvasTexture[]>;
  return { ...frames, dispose: () => dirs.forEach((d) => frames[d].forEach((t) => t.dispose())) };
}

/** High-craft 48×48 dark-folklore black cat sprite with emerald-jade eyes, silk collar & crisp outline. */
function drawBlackCatFrame(facing: 'left' | 'right', step: number, alert: boolean): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas(48, 48);
  if (facing === 'left') { c.translate(48, 0); c.scale(-1, 1); }
  const ink = '#0d0b12', fur = '#201e27', rim = '#5a5768';
  const poly = (color: string, ...pts: number[]) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fill();
  };
  const gait = [0, 3, 0, -3][step], up = alert ? 5 : 0;
  for (const side of [-1, 1]) for (const leg of [-1, 1]) {
    const hip = 24 + leg * 8 + side * 1.5, foot = hip + gait * leg * side, y = 47 - (side === 1 && step % 2 === 1 ? 2 : side < 0 ? 1 : 0);
    poly(ink, hip - 3, 30, hip + 2, 29, foot + 1, y - 3, foot + 3, y - 2, foot + 3, y, foot - 2, y, foot - 2, y - 4, hip - 3, 37);
    if (side > 0) px(c, foot, y - 2, 2, 1, rim);
  }
  c.strokeStyle = ink; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(17, 29);
  if (alert) c.bezierCurveTo(2, 18, 14, 7, 4, 8); else c.bezierCurveTo(0, 29, 12, 14 + step, 4, 17 + step);
  c.stroke();
  c.strokeStyle = fur; c.lineWidth = 3; c.stroke();
  poly(ink, 12, 32, 13, 24 - up, 18, 21 - up, 28, 21 - up, 34, 22, 39, 25, 36, 35, 30, 37, 25, 35, 18, 37, 13, 38);
  poly(fur, 13, 31, 14, 25 - up, 19, 22 - up, 27, 22 - up, 35, 25, 31, 32, 24, 31, 20, 30, 16, 35);
  poly(rim, 15, 24 - up, 19, 21 - up, 26, 21 - up, 30, 23 - up, 20, 23 - up);
  poly(ink, 28, 10, 34, 16, 39, 15, 44, 9, 44, 19, 46, 23, 44, 27, 39, 30, 33, 30, 27, 25, 26, 20);
  poly(fur, 29, 14, 34, 18, 40, 16, 43, 12, 43, 19, 45, 22, 42, 26, 38, 28, 31, 25, 29, 20);
  poly('#8c494d', 29, 12, 33, 16, 30, 17); poly('#8c494d', 43, 12, 43, 16, 40, 16);
  // Crisp glowing jade-emerald cat eyes (amber-orange when alerted) + red silk collar & brass bell
  for (const x of [33, 41]) {
    drawRects(c, [
      [x - 1, 20, 4, 4, ink],
      [x, 20, alert ? 3 : 2, alert ? 4 : 3, alert ? '#ff9c32' : '#58e3a8'],
      [x + 1, 21, 1, 2, '#0d1a14'],
      [x, 20, 1, 1, '#e8fff5'],
    ]);
  }
  drawRects(c, [[38, 25, 2, 1, '#a08f7e'], [43, 25, 4, 1, rim], [26, 25, 5, 1, rim]]);
  poly('#a6262a', 27, 26, 34, 29, 39, 29, 37, 31, 30, 31, 27, 29);
  drawRects(c, [[34, 31, 4, 4, '#c48632'], [35, 31, 2, 2, '#fff5b2'], [34, 34, 4, 1, '#5e3c1e']]);
  return makePixelTexture(canvas);
}

export function createBlackCatSprites(): CatSpriteFrames {
  const left = [0, 1, 2, 3].map((i) => drawBlackCatFrame('left', i, false));
  const right = [0, 1, 2, 3].map((i) => drawBlackCatFrame('right', i, false));
  const alertLeft = drawBlackCatFrame('left', 0, true), alertRight = drawBlackCatFrame('right', 0, true);
  return { left, right, alertLeft, alertRight, dispose: () => [...left, ...right, alertLeft, alertRight].forEach((t) => t.dispose()) };
}

export function loadExternalPixelTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      resolve(t);
    }, undefined, reject);
  });
}

const NPC_PALETTE: Record<CoreNpcArchetype, [string, string, string, string, string, string | null]> = {
  noodle_chef: ['#2e4762', '#393e48', '#d9ceb8', '#7c2b2b', '#1b1a20', null],
  watchman:    ['#28303b', '#31343c', '#c79b44', '#86302a', '#1d1c22', '#1a1920'],
  doctor:      ['#564636', '#3d3f46', '#bca072', '#6e2828', '#685b54', '#221e24'],
  paper_boss:  ['#22304c', '#323540', '#cfc5b4', '#9a2929', '#b2afa8', null],
  school_pair: ['#3a4c5e', '#393d46', '#d6cbb8', '#7c2b2b', '#1a171d', null],
  boatman:     ['#5b4d36', '#333b3d', '#87724c', '#6e5c3e', '#262220', '#7e6742'],
  monk:        ['#8c5824', '#58442c', '#c9933c', '#823426', '#d9c4a6', null],
};

/**
 * High-resolution 64×96 dark-folklore pixel-art NPC generator matching Lin Xiaozhan's
 * slender anime-ink proportions, grounded boots (feet flush at y=95), draped robes, and props.
 */
function renderDetailedNpc64x96(archetype: CoreNpcArchetype, stage: 0 | 1 | 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 96);
  const O = '#120e14';
  const [r0, r1, a0, a1, hairCol, hatCol] = NPC_PALETTE[archetype];
  const drained = stage === 1, eldritch = stage === 2;
  const robe = eldritch ? '#2a2229' : drained ? r1 : r0;
  const robeHi = eldritch ? '#473138' : drained ? '#4e525c' : '#fff0c424';
  const robeSh = '#0c08126e';
  const accent = eldritch ? '#9e2624' : drained ? a1 : a0;
  const skin = eldritch ? '#b8bec2' : drained ? '#c5cacd' : '#ecd0b4';

  // 1. Grounded cloth shoes & dark trousers flush at y=95 (zero floating or buried feet)
  for (const side of [-1, 1]) {
    const lx = side < 0 ? 23 : 35;
    drawRects(ctx, [
      [lx, 78, 7, 14, O], [lx + 1, 79, 5, 11, '#262228'],
      [lx + (side < 0 ? -2 : 0), 91, 9, 5, O], [lx + (side < 0 ? -1 : 1), 92, 7, 3, '#4c3e36'],
    ]);
  }

  // 2. Layered slender Republican/ancient Chinese long gown (长衫 / 僧袍 / 蓑衣)
  for (let y = 32; y <= 84; y++) {
    const t = (y - 32) / 52;
    const hw = Math.round(y < 40 ? 8 + (y - 32) * 0.75 : 13 + t * 5.5);
    px(ctx, 32 - hw, y, hw * 2, 1, O);
    if (y === 84) break;
    drawRects(ctx, [
      [33 - hw, y, hw * 2 - 2, 1, robe],
      [33 - hw, y, 4, 1, robeHi],
      [29 + hw, y, 4, 1, robeSh],
    ]);
    if (y > 46) px(ctx, 36, y, 2, 1, '#120a1655');
    // Sleeves & hands
    if (y >= 36 && y <= 62) {
      const reach = Math.min(18, 12 + Math.floor((y - 35) / 4));
      for (const sx of [31 - reach - 5, 33 + reach]) {
        drawRects(ctx, [[sx, y, 6, 1, O], [sx + 1, y, 4, 1, y > 57 ? skin : robe]]);
        if (y === 56) px(ctx, sx + 1, y, 4, 2, accent);
      }
    }
  }

  // Crossed collar lapel, silk sash & archetype-specific garment details
  for (let i = 0; i < 11; i++) {
    drawRects(ctx, [[23 + i, 33 + i, 3, 2, accent], [39 - i, 33 + i, 2, 2, accent]]);
  }
  drawRects(ctx, [[20, 50, 24, 4, '#24181a'], [29, 50, 6, 4, '#a67b42']]);

  if (archetype === 'monk') {
    // Diagonal saffron-ochre kasaya drape + 108 wooden prayer beads + brass zen staff (锡杖)
    for (let i = 0; i < 24; i++) px(ctx, 20 + i, 36 + Math.floor(i * 1.15), 5, 4, eldritch ? '#9e2624' : '#b87a2e');
    for (let b = 0; b < 7; b++) px(ctx, 25 + b * 2, 43 + Math.round(Math.sin((b / 6) * Math.PI) * 5), 2, 2, '#3d2214');
    drawRects(ctx, [[52, 16, 3, 79, O], [53, 17, 1, 77, '#6b4d2c'], [50, 12, 7, 7, O], [51, 13, 5, 5, '#c79b46'], [52, 14, 3, 3, '#120e14']]);
    if (eldritch) {
      for (let a = 0; a < 5; a++) drawRects(ctx, [[4, 32 + a * 7, 12, 4, '#dfd3be'], [48, 32 + a * 7, 12, 4, '#dfd3be']]);
    }
  } else if (archetype === 'noodle_chef') {
    drawRects(ctx, [[24, 52, 16, 29, O], [25, 53, 14, 27, accent]]);
    if (eldritch) drawRects(ctx, [[16, 42, 32, 18, '#1a181e'], [19, 44, 26, 4, '#b5342a']]);
  } else if (archetype === 'watchman') {
    drawRects(ctx, [[44, 48, 12, 12, O], [45, 49, 10, 10, drained ? '#72302a' : '#cfa24a'], [48, 52, 4, 4, '#ebd082']]);
  } else if (archetype === 'boatman') {
    drawRects(ctx, [[52, 10, 4, 85, O], [53, 11, 2, 83, '#7c6642']]);
  } else if (archetype === 'school_pair') {
    drawRects(ctx, [[44, 50, 16, 38, O], [45, 51, 14, 36, drained ? '#3a3e48' : '#31496b'], [46, 34, 12, 15, O], [47, 35, 10, 13, skin], [49, 40, 2, 3, '#1a151b'], [53, 40, 2, 3, '#1a151b']]);
  }

  // 3. Slender expressive head (y = 10..33), dark ink outline, hair/hat & stage eyes
  const headW = [6, 9, 10, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 7, 6];
  for (let i = 0; i < headW.length; i++) {
    const y = 11 + i * 1.5, w = headW[i];
    drawRects(ctx, [[32 - w, y, w * 2, 2, O], [33 - w, y, w * 2 - 2, 2, skin], [30 + w, y, 2, 2, '#6d413755']]);
  }
  if (archetype === 'monk') {
    // Shaved monk head with subtle incense scars (戒疤) & serene brow
    drawRects(ctx, [[27, 15, 2, 2, '#8c694a'], [31, 14, 2, 2, '#8c694a'], [35, 15, 2, 2, '#8c694a']]);
    if (eldritch) drawRects(ctx, [[24, 6, 16, 9, '#f0eadc'], [28, 3, 8, 5, '#ffffff'], [31, 1, 2, 3, '#e5b85c']]);
  } else {
    drawRects(ctx, [[22, 11, 20, 5, hairCol], [21, 14, 4, 11, hairCol], [39, 14, 4, 11, hairCol], [25, 9, 14, 4, hairCol]]);
    if (archetype === 'doctor' || archetype === 'watchman') {
      drawRects(ctx, [[27, 29, 10, 4, hairCol], [29, 33, 6, 4, hairCol]]);
    }
  }
  if (archetype === 'boatman') {
    drawRects(ctx, [[12, 9, 40, 7, O], [14, 10, 36, 5, hatCol ?? '#7e6742'], [20, 5, 24, 6, '#967c50']]);
  } else if (hatCol) {
    drawRects(ctx, [[21, 8, 22, 7, O], [22, 9, 20, 5, hatCol]]);
  }

  // Facial features (warm calm eyes -> hollow drained eyes -> glowing crimson/gold eldritch eyes)
  if (eldritch) {
    drawRects(ctx, [[25, 21, 5, 5, '#1a0c12'], [34, 21, 5, 5, '#1a0c12'], [27, 22, 2, 2, '#e8483c'], [36, 22, 2, 2, '#e8483c'], [28, 28, 8, 3, '#7c1a1e']]);
  } else if (drained) {
    drawRects(ctx, [[25, 21, 5, 5, '#2b202e'], [34, 21, 5, 5, '#2b202e'], [27, 23, 2, 2, '#e8e4dc'], [36, 23, 2, 2, '#e8e4dc'], [28, 28, 8, 2, '#6e2326']]);
  } else {
    drawRects(ctx, [[25, 20, 5, 1, '#3d2c28'], [34, 20, 5, 1, '#3d2c28'], [26, 22, 3, 3, '#1c1518'], [35, 22, 3, 3, '#1c1518'], [26, 22, 1, 1, '#f4ebe0'], [35, 22, 1, 1, '#f4ebe0'], [29, 28, 6, 2, '#b07864']]);
  }
  return makePixelTexture(canvas);
}

export function createTownsfolkNpcSprites(variant: 'herbalist' | 'elder'): NpcSpritePair {
  const arch: CoreNpcArchetype = variant === 'herbalist' ? 'doctor' : 'watchman';
  const surface = renderDetailedNpc64x96(arch, 0);
  const spirit = renderDetailedNpc64x96(arch, 1);
  return { surface, spirit, dispose: () => { surface.dispose(); spirit.dispose(); } };
}

export function createThreeStateNpcSprites(archetype: CoreNpcArchetype): ThreeStateNpcSprites {
  const stage0 = renderDetailedNpc64x96(archetype, 0);
  const stage1 = renderDetailedNpc64x96(archetype, 1);
  const stage2 = renderDetailedNpc64x96(archetype, 2);
  return { stage0, stage1, stage2, dispose: () => { stage0.dispose(); stage1.dispose(); stage2.dispose(); } };
}
