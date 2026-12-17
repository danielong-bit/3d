import type { LinExpression } from '../data/assetRegistry';
import LIN_FULLBODY_SRC from '../assets/full.png';

export const LIN_PORTRAIT_SHEET_URL = '/assets/aistudio/image_e7fee6f6.png';
export const LIN_WALK_SHEET_URL = '/assets/aistudio/image_88b438d7.png';
export const LIN_TURNAROUND_URL = '/assets/aistudio/image_9324f559.png';
export const LIN_KEY_ART_URL = '/assets/aistudio/image_b3c7bd45.png';
export const TOWN_MAP_ART_URL = '/assets/aistudio/image_4212a6fa.png';

/**
 * Strips bright #00ff00 green-screen pixels from a source rectangle with soft
 * edge feathering and green-spill suppression so dark hair & jacket edges look crisp.
 */
export function chromaKeyRegion(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw));
  canvas.height = Math.max(1, Math.round(sh));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const maxRB = r > b ? r : b;
    const excess = g - maxRB;
    if (g > 110 && excess > 48) {
      d[i + 3] = 0;
    } else if (g > 85 && excess > 18) {
      const t = (excess - 18) / 30;
      d[i + 3] = Math.round(d[i + 3] * (1 - t));
      d[i + 1] = Math.min(g, maxRB + 6);
    } else if (excess > 6) {
      d[i + 1] = Math.min(g, maxRB + 6);
    }
  }
  ctx.putImageData(frame, 0, 0);
  return canvas;
}

export type { LinExpression };

type QuadrantKey = 'tl' | 'tr' | 'bl' | 'br';
const EXPR_TO_QUAD: Record<LinExpression, QuadrantKey> = {
  neutral: 'tl',
  determined: 'tr',
  alert: 'tr',
  shocked: 'bl',
  sad: 'br',
};

let portraitCache: Record<QuadrantKey, string> | null = null;
let portraitPromise: Promise<Record<QuadrantKey, string>> | null = null;

export function getLinExpressionDataUrl(expr: LinExpression): Promise<string> {
  const quad = EXPR_TO_QUAD[expr] ?? 'tl';
  if (portraitCache) return Promise.resolve(portraitCache[quad]);
  if (!portraitPromise) {
    portraitPromise = new Promise((resolve, reject) => {
      if (typeof Image === 'undefined') return reject(new Error('No DOM Image'));
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const hw = Math.floor(img.naturalWidth / 2);
        const hh = Math.floor(img.naturalHeight / 2);
        const pad = 4;
        const cut = (cx: number, cy: number) =>
          chromaKeyRegion(img, cx + pad, cy + pad, hw - pad * 2, hh - pad * 2).toDataURL('image/png');
        portraitCache = { tl: cut(0, 0), tr: cut(hw, 0), bl: cut(0, hh), br: cut(hw, hh) };
        resolve(portraitCache);
      };
      img.onerror = () => reject(new Error('Failed to load Lin portrait sheet'));
      img.src = LIN_PORTRAIT_SHEET_URL;
    });
  }
  return portraitPromise.then((map) => map[quad]);
}

const fullBodyCutoutCache = new Map<string, Promise<string>>();

/**
 * Produces a transparent single-figure vertical full-body portrait of Lin Xiaozhan:
 * slices the left front figure if fed a 3-view horizontal sheet, flood-fills away
 * uniform corner / bright white-grey / green-screen backdrops, and tightly centers her.
 */
export function getLinFullBodyCutoutDataUrl(srcUrl?: string): Promise<string> {
  const url = srcUrl || LIN_FULLBODY_SRC;
  const cached = fullBodyCutoutCache.get(url);
  if (cached) return cached;
  const p = new Promise<string>((resolve, reject) => {
    if (typeof Image === 'undefined') return reject(new Error('No DOM Image'));
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const isMultiView = img.naturalWidth > img.naturalHeight * 1.15;
      const sw = isMultiView ? Math.floor(img.naturalWidth / 3) : img.naturalWidth;
      const sh = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = Math.max(1, sw); c.height = Math.max(1, sh);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return resolve(url);
      ctx.drawImage(img, 0, 0, sw, sh, 0, 0, c.width, c.height);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data, w = c.width, h = c.height;
      // Sample top-left & top-right corner backdrop average
      const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
      let br = 0, bg = 0, bb = 0;
      for (const idx of corners) { br += d[idx]; bg += d[idx + 1]; bb += d[idx + 2]; }
      br /= 4; bg /= 4; bb /= 4;
      const isBg = (idx: number) => {
        const r = d[idx], g = d[idx + 1], b = d[idx + 2], a = d[idx + 3];
        if (a < 18) return true;
        if (r > 222 && g > 222 && b > 222) return true;
        if (g > 110 && g - Math.max(r, b) > 42) return true;
        return Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb) <= 46;
      };
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0, tail = 0;
      const push = (x: number, y: number) => {
        const pIdx = y * w + x;
        if (visited[pIdx] || !isBg(pIdx * 4)) return;
        visited[pIdx] = 1; queue[tail++] = pIdx;
      };
      for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
      for (let y = 1; y < h - 1; y++) { push(0, y); push(w - 1, y); }
      while (head < tail) {
        const cur = queue[head++];
        d[cur * 4 + 3] = 0;
        const cx = cur % w, cy = (cur - cx) / w;
        if (cx > 0) push(cx - 1, cy);
        if (cx < w - 1) push(cx + 1, cy);
        if (cy > 0) push(cx, cy - 1);
        if (cy < h - 1) push(cx, cy + 1);
      }
      // Tighten to opaque bounding box so equipment anchor lines hit exact anatomy
      let minX = w, minY = h, maxX = 0, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 20) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
      if (maxX <= minX || maxY <= minY) return resolve(c.toDataURL('image/png'));
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      const padX = Math.round(bw * 0.06), padY = Math.round(bh * 0.03);
      const out = document.createElement('canvas');
      out.width = bw + padX * 2; out.height = bh + padY * 2;
      const octx = out.getContext('2d');
      octx?.drawImage(c, minX, minY, bw, bh, padX, padY, bw, bh);
      resolve(out.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to load Lin full-body portrait'));
    img.src = url;
  });
  fullBodyCutoutCache.set(url, p);
  return p;
}
