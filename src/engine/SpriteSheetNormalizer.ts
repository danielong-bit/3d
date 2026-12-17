import * as THREE from 'three';
import { chromaKeyAndDespill, segmentProjection } from './spriteProjection.utils';

export const NORMALIZED_FRAME_SIZE = 256;
export const NORMALIZED_MAX_DIM_TARGET = 228;
export const NORMALIZED_FOOT_MARGIN = 4;

export interface NormalizedSpriteSheet {
  /** 3 rows (0: front, 1: right, 2: back) x 4 cols independent CanvasTextures */
  frames: THREE.CanvasTexture[][];
  /** Matching 3 x 4 transparent PNG data URLs for F9 self-check preview strip */
  previewDataUrls: string[][];
  /** Exact bounding box metrics per cell + global uniform scale for diagnostics */
  boxes: Array<Array<{ w: number; h: number }>>;
  maxDim: number;
  globalScale: number;
  sourceUrl: string;
  dispose: () => void;
}

const ROWS = 3;
const COLS = 4;

interface CharCrop {
  valid: boolean;
  x0: number; y0: number;
  charW: number; charH: number;
  upperCenterX: number;
}

/**
 * Transparent-gap projection sprite sheet normalizer (ZERO fixed imgW/4 or imgH/3 cuts!):
 * 1. Full-sheet chroma-key + edge despill.
 * 2. Horizontal projection -> 3 exact row spans.
 * 3. Per-row vertical projection -> 4 intact character spans (zero severed limbs).
 * 4. Per-character tight Y trim + upper-body (top 55%) center-of-mass X lock to x = 128.
 * 5. Global uniform scale (228 / maxDim) -> 12 independent 256x256 CanvasTextures.
 */
export function normalizeSpriteSheetBundle(
  image: HTMLImageElement,
  sourceUrl = ''
): NormalizedSpriteSheet {
  const keyed = chromaKeyAndDespill(image);
  const srcW = keyed.width, srcH = keyed.height;
  const srcCtx = keyed.getContext('2d', { willReadFrequently: true });
  const srcData = srcCtx ? srcCtx.getImageData(0, 0, srcW, srcH).data : null;

  // Step 2: Horizontal projection -> 3 true row spans
  const rowCounts = new Int32Array(srcH);
  if (srcData) {
    for (let y = 0; y < srcH; y++) {
      let cnt = 0;
      const rowBase = y * srcW;
      for (let x = 0; x < srcW; x++) {
        if (srcData[(rowBase + x) * 4 + 3] > 30) cnt++;
      }
      rowCounts[y] = cnt;
    }
  }
  const rowSpans = segmentProjection(rowCounts, 5, 6, 24, 600, ROWS);

  // Step 3 & 4: Per-row vertical projection -> 4 intact sprites + tight Y & upper-body centerX
  const crops: CharCrop[][] = [];
  let maxDim = 1;

  for (let r = 0; r < ROWS; r++) {
    const rowSpan = rowSpans[r] ?? { start: 0, end: srcH - 1, mass: 0 };
    const colCounts = new Int32Array(srcW);
    if (srcData) {
      for (let y = rowSpan.start; y <= rowSpan.end; y++) {
        const rowBase = y * srcW;
        for (let x = 0; x < srcW; x++) {
          if (srcData[(rowBase + x) * 4 + 3] > 30) colCounts[x]++;
        }
      }
    }
    const colSpans = segmentProjection(colCounts, 3, 6, 20, 500, COLS);
    const rowCrops: CharCrop[] = [];

    for (let c = 0; c < COLS; c++) {
      const colSpan = colSpans[c];
      let minX = srcW, maxX = -1, minY = srcH, maxY = -1;
      if (srcData && colSpan) {
        for (let y = rowSpan.start; y <= rowSpan.end; y++) {
          const rowBase = y * srcW;
          for (let x = colSpan.start; x <= colSpan.end; x++) {
            if (srcData[(rowBase + x) * 4 + 3] > 30) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
      }

      if (srcData && maxX >= minX && maxY >= minY) {
        const charW = maxX - minX + 1, charH = maxY - minY + 1;
        const upperEndY = minY + Math.floor(charH * 0.55);
        let sumX = 0, upperCount = 0;
        for (let y = minY; y <= upperEndY; y++) {
          const rowBase = y * srcW;
          for (let x = minX; x <= maxX; x++) {
            if (srcData[(rowBase + x) * 4 + 3] > 30) { sumX += x; upperCount++; }
          }
        }
        const upperCenterX = upperCount > 0 ? sumX / upperCount : (minX + maxX) * 0.5;
        if (charW > maxDim) maxDim = charW;
        if (charH > maxDim) maxDim = charH;
        rowCrops.push({ valid: true, x0: minX, y0: minY, charW, charH, upperCenterX });
      } else {
        rowCrops.push({ valid: false, x0: 0, y0: 0, charW: 0, charH: 0, upperCenterX: 0 });
      }
    }
    crops.push(rowCrops);
  }

  // Step 5: Global uniform scale + upper-body center locked to x=128 + feet locked to y=252
  const globalScale = NORMALIZED_MAX_DIM_TARGET / maxDim;
  const frames: THREE.CanvasTexture[][] = [];
  const previewDataUrls: string[][] = [];
  const boxes: Array<Array<{ w: number; h: number }>> = [];

  for (let r = 0; r < ROWS; r++) {
    const rowFrames: THREE.CanvasTexture[] = [], rowUrls: string[] = [], rowBoxes: Array<{ w: number; h: number }> = [];
    for (let c = 0; c < COLS; c++) {
      const crop = crops[r][c];
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = NORMALIZED_FRAME_SIZE; frameCanvas.height = NORMALIZED_FRAME_SIZE;
      const fctx = frameCanvas.getContext('2d');

      if (fctx && crop.valid) {
        const drawW = Math.round(crop.charW * globalScale);
        const drawH = Math.round(crop.charH * globalScale);
        const rawDx = Math.round(NORMALIZED_FRAME_SIZE * 0.5 - (crop.upperCenterX - crop.x0) * globalScale);
        const dx = Math.max(2, Math.min(NORMALIZED_FRAME_SIZE - drawW - 2, rawDx));
        const dy = Math.round(NORMALIZED_FRAME_SIZE - drawH - NORMALIZED_FOOT_MARGIN);
        fctx.imageSmoothingEnabled = false;
        fctx.drawImage(keyed, crop.x0, crop.y0, crop.charW, crop.charH, dx, dy, drawW, drawH);
        rowBoxes.push({ w: crop.charW, h: crop.charH });
      } else {
        rowBoxes.push({ w: 0, h: 0 });
      }

      const tex = new THREE.CanvasTexture(frameCanvas);
      tex.repeat.set(1, 1); tex.offset.set(0, 0);
      tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;

      rowFrames.push(tex); rowUrls.push(frameCanvas.toDataURL('image/png'));
    }
    frames.push(rowFrames); previewDataUrls.push(rowUrls); boxes.push(rowBoxes);
  }

  return {
    frames, previewDataUrls, boxes, maxDim, globalScale, sourceUrl,
    dispose() { for (const row of frames) for (const tex of row) tex.dispose(); },
  };
}

export function normalizeSpriteSheet(image: HTMLImageElement): THREE.CanvasTexture[][] {
  return normalizeSpriteSheetBundle(image).frames;
}

// ── Persistent Singleton Cache ──
let cachedSheet: NormalizedSpriteSheet | null = null;
const sheetListeners = new Set<(sheet: NormalizedSpriteSheet | null) => void>();

export const getCachedNormalizedLinSheet = (): NormalizedSpriteSheet | null => cachedSheet;
export function subscribeNormalizedLinSheet(listener: (sheet: NormalizedSpriteSheet | null) => void): () => void {
  sheetListeners.add(listener); listener(cachedSheet);
  return () => { sheetListeners.delete(listener); };
}
function setCachedNormalizedLinSheet(next: NormalizedSpriteSheet): void {
  const prev = cachedSheet; cachedSheet = next;
  sheetListeners.forEach((fn) => fn(next));
  if (prev && prev !== next) prev.dispose();
}
export function loadNormalizedLinSheet(url: string, onReady: (bundle: NormalizedSpriteSheet) => void): () => void {
  if (cachedSheet && cachedSheet.sourceUrl === url) { onReady(cachedSheet); return () => {}; }
  let cancelled = false;
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (cancelled) return;
    const bundle = normalizeSpriteSheetBundle(img, url);
    setCachedNormalizedLinSheet(bundle);
    onReady(bundle);
  };
  img.src = url;
  return () => { cancelled = true; img.onload = null; };
}
