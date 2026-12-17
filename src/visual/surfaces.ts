import * as THREE from 'three';

// All fields wrap in both axes, including the normal stencil and chipped grout.
const size = 1024;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const ease = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function seeded(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
}

function field(n: number, cols: number, rows: number, seed: number) {
  const rand = seeded(seed);
  const lattice = Float32Array.from({ length: cols * rows }, rand);
  const data = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const gy = y * rows / n, iy = Math.floor(gy), fy = ease(gy - iy);
    const a = iy * cols, b = ((iy + 1) % rows) * cols;
    for (let x = 0; x < n; x++) {
      const gx = x * cols / n, ix = Math.floor(gx), next = (ix + 1) % cols;
      const left = mix(lattice[a + ix], lattice[b + ix], fy);
      const right = mix(lattice[a + next], lattice[b + next], fy);
      data[y * n + x] = mix(left, right, ease(gx - ix));
    }
  }
  return data;
}

function texture(n: number, bytes: Uint8Array, srgb = false) {
  const t = new THREE.DataTexture(bytes, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function pixels(n: number, strength: number) {
  const heights = new Float32Array(n * n);
  const rgb = new Uint8ClampedArray(n * n * 4);
  const orm = new Uint8ClampedArray(rgb.length);
  function set(i: number, r: number, g: number, b: number, h: number, rough: number, solid = 1) {
    heights[i] = h;
    const offset = i * 4;
    rgb[offset] = r;
    rgb[offset + 1] = g;
    rgb[offset + 2] = b;
    rgb[offset + 3] = 255;
    // The custom road shader reads height and stone coverage. Three uses green only.
    orm[offset] = h * 255;
    orm[offset + 1] = rough * 255;
    orm[offset + 2] = solid * 255;
    orm[offset + 3] = 255;
  }
  function finish() {
    const normals = new Uint8ClampedArray(rgb.length);
    const mask = n - 1;
    for (let y = 0; y < n; y++) {
      const row = y * n, below = ((y - 1) & mask) * n, above = ((y + 1) & mask) * n;
      for (let x = 0; x < n; x++) {
        const dx = (heights[row + ((x - 1) & mask)] - heights[row + ((x + 1) & mask)]) * strength;
        const dy = (heights[below + x] - heights[above + x]) * strength;
        const w = 127.5 / Math.sqrt(1 + dx * dx + dy * dy);
        const p = (row + x) * 4;
        normals[p] = 127.5 + dx * w;
        normals[p + 1] = 127.5 + dy * w;
        normals[p + 2] = 127.5 + w;
        normals[p + 3] = 255;
      }
    }
    return new THREE.MeshStandardMaterial({
      map: texture(n, new Uint8Array(rgb.buffer), true),
      normalMap: texture(n, new Uint8Array(normals.buffer)),
      roughnessMap: texture(n, new Uint8Array(orm.buffer)),
      metalness: 0, roughness: 1
    });
  }
  return { set, finish };
}

function timber() {
  const n = 512, out = pixels(n, 1.8);
  const warp = field(n, 5, 3, 905), rings = field(n, 35, 5, 811);
  const pore = field(n, 193, 14, 1481), rand = seeded(2849);
  for (let i = 0; i < n * n; i++) {
    const u = (i % n) / n;
    const wave = Math.sin(u * Math.PI * 88 + 8 * warp[i] + 2 * rings[i]);
    const channel = Math.max(0, wave - .73) * 3;
    const dry = Math.max(0, -warp[i] - .23);
    const noise = rand();
    const grain = 18 * rings[i] + 14 * warp[i] + 16 * pore[i] - 29 * channel + noise * 9;
    out.set(i, 92 + grain, 58 + grain * .78 + dry * 9, 41 + grain * .65 + dry * 17,
      .62 + rings[i] * .046 + pore[i] * .034 - channel * .086 + noise * .011,
      .39 + dry * .18 + channel * .15 + noise * .035);
  }
  return out.finish();
}

export function surfaces() {
  const cloud = field(size, 5, 5, 5342), vein = field(size, 13, 13, 981);
  const wear = field(size, 32, 32, 4153), chip = field(size, 93, 93, 534);
  const pits = field(size, 227, 227, 1065);
  function mineral(type: 'slate' | 'brick' | 'stone' | 'roof') {
    const slate = type === 'slate', roof = type === 'roof', brick = type === 'brick';
    const block = slate || brick;
    const n = block ? size : size / 2;
    const out = pixels(n, slate ? 2.2 : 2.8);
    const cols = slate ? 4 : 7, rows = slate ? 7 : 17;
    const rand = seeded(51 + rows);
    const courses = Array.from({ length: rows }, (_, y) => ({
      offset: (y & 1) * .52 + rand() * .13,
      joints: Array.from({ length: cols + 1 }, (_, j) => j + (j && j < cols ? rand() * .17 : 0)),
      tone: Array.from({ length: cols }, rand),
      level: Array.from({ length: cols }, rand)
    }));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = (y * size + x) * (size / n);
        const a = cloud[k], b = vein[k], c = wear[k], d = chip[k], e = pits[k], f = rand();
        const grain = e * .7 + f * .48 + d * .46;
        let coverage = 1, level = 0, tone = 0, edge = 0;
        if (block) {
          const v = (y + n + 3 * b + c * 2.2 + d * 1.2 + e * .72) * rows / n;
          const row = Math.floor(v), band = courses[row % rows];
          const u = ((x + n + a * 6 + c * 2.9 + d * 1.4 + e) * cols / n + band.offset) % cols;
          let j = Math.floor(u);
          if (u < band.joints[j]) j--;
          else if (u >= band.joints[j + 1]) j++;
          const dx = Math.min(u - band.joints[j], band.joints[j + 1] - u) * n / cols;
          const dy = Math.min(v - row, row + 1 - v) * n / rows;
          const radius = Math.max(0, 8 - dx - dy);
          const erosion = Math.max(0, d + e * .55 - .4);
          const gap = Math.min(dx, dy) - .09 * radius * radius - erosion * 3.1 + f * .36;
          coverage = ease(clamp((gap - .46) / (slate ? 5.8 : 4.5)));
          level = band.level[j];
          tone = band.tone[j];
          edge = Math.max(0, 1 - Math.abs(gap - 5) / 2.5);
        }
        const seam = Math.abs(b + .51 * c + .27 * d + .13 * e + .04 * f);
        const fissure = clamp(1 - seam * 20) * clamp(-a * 2 - .21);
        const lichen = clamp(1.4 * (a - .49) + .45 * c + .35 * d + .24 * e);
        const tint = 13 * a + 9 * b + 10 * c + 12 * d + 18 * grain + 19 * tone + 10 * edge - fissure * 38;
        const base = (slate ? 89 : brick ? 96 : roof ? 61 : 108) + tint;
        const mortar = 25 + 11 * grain + 5 * b;
        const lum = mix(mortar, base, coverage);
        const weather = lichen * (slate ? .37 : 1);
        const h = .09 + coverage * (.62 + .045 * level - .056 * fissure) + .03 * c + .02 * d + .021 * grain;
        const rough = (slate ? .25 : roof ? .34 : .44) + .105 * c + .08 * grain + .08 * level;
        out.set(y * n + x, lum - 5 - weather * 20, lum + 4 - weather * 6, lum + 11 - weather * 36,
          h, mix(.65, rough, coverage) + .14 * weather, coverage);
      }
    }
    return out.finish();
  }
  return { wood: timber(), brick: mineral('brick'), stone: mineral('stone'), roof: mineral('roof'), slate: mineral('slate') };
}
