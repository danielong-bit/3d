export interface SpanRun {
  start: number;
  end: number;
  mass: number;
}

/**
 * Strips bright green-screen background + 4-neighbor green spill suppression.
 */
export function chromaKeyAndDespill(img: HTMLImageElement): HTMLCanvasElement {
  const w = Math.max(1, img.naturalWidth || img.width);
  const h = Math.max(1, img.naturalHeight || img.height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const maxRB = r > b ? r : b;
    const excess = g - maxRB;

    if (g > 110 && g > r * 1.22 && g > b * 1.22 && excess > 35) {
      d[i + 3] = 0;
    } else if (g > 85 && excess > 18) {
      const t = Math.min(1, (excess - 18) / 22);
      d[i + 3] = Math.round(a * (1 - t));
      d[i + 1] = Math.min(g, maxRB);
    } else if (excess > 6) {
      d[i + 1] = Math.min(g, maxRB);
    }
  }

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = (rowOff + x) * 4;
      if (d[idx + 3] === 0) continue;
      const touchesKeyed =
        (x > 0 && d[idx - 1] === 0) ||
        (x < w - 1 && d[idx + 7] === 0) ||
        (y > 0 && d[idx - w * 4 + 3] === 0) ||
        (y < h - 1 && d[idx + w * 4 + 3] === 0);
      if (touchesKeyed) {
        const maxRB = d[idx] > d[idx + 2] ? d[idx] : d[idx + 2];
        if (d[idx + 1] > maxRB) d[idx + 1] = maxRB;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Finds contiguous projection spans where counts[i] >= minCount, merges tiny internal
 * gaps <= maxGap, filters noise, splits widest span at its 35%-65% valley if < targetCount,
 * and returns the top targetCount spans ordered by ascending coordinate.
 */
export function segmentProjection(
  counts: Int32Array,
  minCount: number,
  maxGap: number,
  minSpan: number,
  minMass: number,
  targetCount: number
): SpanRun[] {
  const runs: SpanRun[] = [];
  let inRun = false, start = 0, mass = 0;

  for (let i = 0; i < counts.length; i++) {
    if (counts[i] >= minCount) {
      if (!inRun) { inRun = true; start = i; mass = 0; }
      mass += counts[i];
    } else if (inRun) {
      runs.push({ start, end: i - 1, mass });
      inRun = false;
    }
  }
  if (inRun) runs.push({ start, end: counts.length - 1, mass });

  const merged: SpanRun[] = [];
  for (const r of runs) {
    const prev = merged[merged.length - 1];
    if (prev && r.start - prev.end - 1 <= maxGap) {
      prev.end = r.end;
      prev.mass += r.mass;
    } else {
      merged.push({ ...r });
    }
  }

  const filtered = merged.filter((r) => r.end - r.start + 1 >= minSpan && r.mass >= minMass);
  if (filtered.length === 0) {
    const step = counts.length / targetCount;
    return Array.from({ length: targetCount }, (_, i) => ({
      start: Math.floor(i * step),
      end: Math.max(0, Math.floor((i + 1) * step) - 1),
      mass: 0,
    }));
  }

  while (filtered.length < targetCount) {
    let widestIdx = 0;
    for (let i = 1; i < filtered.length; i++) {
      if (filtered[i].end - filtered[i].start > filtered[widestIdx].end - filtered[widestIdx].start) {
        widestIdx = i;
      }
    }
    const target = filtered[widestIdx];
    const span = target.end - target.start + 1;
    if (span < 4) break;
    const midLo = target.start + Math.floor(span * 0.35);
    const midHi = target.start + Math.floor(span * 0.65);
    let splitAt = Math.floor((midLo + midHi) / 2);
    let minVal = Infinity;
    for (let i = midLo; i <= midHi; i++) {
      if (counts[i] < minVal) { minVal = counts[i]; splitAt = i; }
    }
    let leftMass = 0, rightMass = 0;
    for (let i = target.start; i < splitAt; i++) leftMass += counts[i];
    for (let i = splitAt + 1; i <= target.end; i++) rightMass += counts[i];
    filtered.splice(
      widestIdx,
      1,
      { start: target.start, end: Math.max(target.start, splitAt - 1), mass: leftMass },
      { start: Math.min(target.end, splitAt + 1), end: target.end, mass: rightMass }
    );
  }

  filtered.sort((a, b) => b.mass - a.mass);
  return filtered.slice(0, targetCount).sort((a, b) => a.start - b.start);
}
