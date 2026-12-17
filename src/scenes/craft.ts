import * as THREE from 'three';
import { Vector3 as V } from 'three';

class Detail {
  positions: number[] = [];
  colors: number[] = [];
  color = new THREE.Color();
  face(color: number, a: V, b: V, c: V, d?: V) {
    this.color.setHex(color);
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    if (d) this.positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    for (let i = 0; i < (d ? 6 : 3); i++) this.colors.push(this.color.r, this.color.g, this.color.b);
  }
  beam(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const a = Array.from({ length: 8 }, (_, i) => new V(x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2));
    this.face(color, a[4], a[5], a[7], a[6]);
    this.face(color, a[1], a[0], a[2], a[3]);
    this.face(color, a[0], a[4], a[6], a[2]);
    this.face(color, a[5], a[1], a[3], a[7]);
    this.face(color, a[6], a[7], a[3], a[2]);
    this.face(color, a[0], a[1], a[5], a[4]);
  }
  taper(color: number, a: V, b: V, r: number, s: number, n = 5) {
    const dir = b.clone().sub(a).normalize();
    const u = dir.clone().cross(Math.abs(dir.z) < 0.95 ? new V(0, 0, 1) : new V(1, 0, 0)).normalize();
    const v = dir.clone().cross(u);
    const rad = (t: number) => u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
    let last = rad(0);
    for (let i = 1; i <= n; i++) {
      const next = rad((2 * Math.PI * i) / n);
      this.face(color, a.clone().addScaledVector(last, r), a.clone().addScaledVector(next, r), b.clone().addScaledVector(next, s), b.clone().addScaledVector(last, s));
      last = next;
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
  mesh(roughness = 0.82) {
    const m = new THREE.Mesh(this.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const cachedGeos = new Map<string, THREE.BufferGeometry>();
const cachedMats = new Map<number, THREE.MeshStandardMaterial>();
function sharedDetailMesh(key: string, roughness: number, build: () => THREE.BufferGeometry) {
  let g = cachedGeos.get(key);
  if (!g) { g = build(); g.userData.shared = true; cachedGeos.set(key, g); }
  let mat = cachedMats.get(roughness);
  if (!mat) { mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness }); mat.userData.shared = true; cachedMats.set(roughness, mat); }
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function tree(style: 'willow' | 'cypress') {
  const m = sharedDetailMesh('tree:' + style, 0.96, () => {
    const t = new Detail();
    let seed = 139;
    const rnd = () => (((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)) / 4294967296);
    const willow = style === 'willow';
    const bark = 0x392d28;
    const height = willow ? 4.55 : 5.74;
    const trunk = (v: number) => new V((willow ? 0.3 : 0.115) * Math.sin(v * 9) - v * 0.16, v * height, Math.sin(v * 11) * 0.12);
    for (let i = 0; i < 10; i++) {
      const th = (2 * Math.PI * i) / 10;
      t.taper(bark, trunk(0.125), new V(Math.sin(th) * 0.84, -0.08, Math.cos(th) * 0.65), 0.145, 0.055);
      t.taper(bark, trunk(i / 10), trunk((i + 1) / 10), 0.245 - i * 0.023, 0.222 - i * 0.023, 8);
    }
    const greens = willow ? [0x243d30, 0x354935, 0x536540, 0x6a754a, 0x435636] : [0x152924, 0x233628, 0x304635, 0x365342, 0x435c41];
    const leaf = (a: V, b: V, w: number) => {
      const mid = a.clone().lerp(b, 0.4);
      const off = new V(w, w * 0.26, (rnd() - 0.5) * w * 2);
      t.face(greens[(rnd() * greens.length) | 0], a, mid.clone().add(off), b, mid.sub(off));
    };
    const spray = (origin: V, angle: number) => {
      const out = new V(Math.sin(angle), 0, Math.cos(angle));
      if (willow) {
        const len = 0.72 + rnd() * 1.65;
        let p = origin;
        for (let i = 1; i <= 10; i++) {
          const f = i / 10;
          const q = origin.clone().addScaledVector(out, 0.52 * Math.sin(f * 2.3));
          q.y += 0.18 * Math.sin(f * 4) - len * f;
          q.x += 0.14 * f * f + 0.05 * Math.sin(f * 6);
          t.face(0x3c452a, p, q, q.clone().add(new V(0.016, 0, 0)), p.clone().add(new V(0.016, 0, 0)));
          for (let j = 0; j < 4; j++) {
            const a = p.clone().lerp(q, rnd());
            leaf(a, a.clone().add(new V((j % 2 ? -1 : 1) * (0.035 + 0.125 * rnd()), -0.1 - rnd() * 0.2, (rnd() - 0.5) * 0.21)), 0.018 + 0.012 * rnd());
          }
          p = q;
        }
      } else {
        for (let i = 0; i < 14; i++) {
          const a = origin.clone().addScaledVector(out, rnd() * 0.18);
          const b = a.clone().addScaledVector(out, 0.12 + 0.19 * rnd());
          b.x += rnd() * 0.36 - 0.18; b.y += rnd() * 0.38 - 0.085;
          leaf(a, b, 0.045 + rnd() * 0.055);
        }
      }
    };
    const count = willow ? 13 : 32;
    for (let i = 0; i < count; i++) {
      const f = i / count, angle = i * 2.4, dir = new V(Math.cos(angle), 0, Math.sin(angle));
      const a = trunk(0.28 + 0.6 * f);
      const span = willow ? (1.88 - 0.8 * f) * (0.77 + rnd() * 0.33) : (0.99 - 0.87 * f) * (0.76 + rnd() * 0.4);
      const b = a.clone().addScaledVector(dir, span * 0.43); b.y += willow ? 0.9 - 0.4 * f : 0.07;
      const c = b.clone().addScaledVector(dir, span * 0.57); c.y += willow ? 0.47 + 0.52 * rnd() : 0.24;
      t.taper(bark, a, b, willow ? 0.107 : 0.06, willow ? 0.062 : 0.036);
      t.taper(bark, b, c, willow ? 0.067 : 0.042, 0.019);
      for (let j = 0; j < 6; j++) {
        const start = b.clone().lerp(c, j / 6), a2 = angle + (j % 2 ? -1 : 1) * (rnd() + 0.45);
        const end = start.clone().add(new V(Math.cos(a2) * 0.36, rnd() * 0.43, Math.sin(a2) * 0.36));
        t.taper(0x41382a, start, end, 0.027, 0.007, 3);
        spray(end, Math.PI / 2 - a2);
      }
    }
    return t.geometry();
  });
  const group = new THREE.Group();
  group.add(m);
  return group;
}

export function tiledRoof(width: number, depth: number, rise: number, mono = false) {
  const key = `roof:${width.toFixed(2)}:${depth.toFixed(2)}:${rise.toFixed(2)}:${mono ? 1 : 0}`;
  return sharedDetailMesh(key, 0.5, () => {
    const t = new Detail();
    const cols = Math.ceil(width / 0.198), run = mono ? depth : depth / 2, rows = Math.ceil(run / 0.31);
    const corner = mono ? 0.23 : Math.min(rise * 0.58, 0.56);
    const y = (x: number, f: number) => rise * Math.max(0, 1 - f) ** 1.65 + corner * (0.55 + 0.45 * f) * Math.abs((2 * x) / width) ** 5;
    for (const side of mono ? [1] : [1, -1]) {
      const at = (x: number, f: number, dy = 0) => new V(x, y(x, f) + dy, side * f * run - (mono ? depth / 2 : 0));
      for (let i = 0; i < cols; i++) {
        const x = width * (i / cols - 0.5), x2 = x + width / cols;
        for (let j = 0; j < rows; j++) {
          const f = j / rows, b = (j + 1) / rows;
          t.face((i + j) % 3 ? 0x25313a : 0x313e47, at(x, f), at(x2, f), at(x2, b, 0.023), at(x, b, 0.023));
          for (const s of [-0.048, 0.048]) t.face(s > 0 ? 0x35414a : 0x46535b, at(x + s, f), at(x, f, 0.065), at(x, b, 0.082), at(x + s, b, 0.02));
        }
        t.face(0x18222a, at(x, 1, 0.03), at(x2, 1, 0.03), at(x2, 1, -0.115), at(x, 1, -0.115));
        t.face(0x52616b, at(x, 1, 0.017), at(x2, 1, 0.017), at(x2, 1, -0.015), at(x, 1, -0.015));
        t.taper(0x39474e, at(x, 0.99), at(x, 1.026), 0.071, 0.069, 8);
        if (i % 2 === 0) t.taper(0x4e3228, at(x, 0.38, -0.08), at(x, 0.975, -0.096), 0.078, 0.067, 4);
        t.face(0x221c1d, at(x, 0, -0.09), at(x2, 0, -0.09), at(x2, 1, -0.1), at(x, 1, -0.1));
        if (!mono && side === 1) t.taper(0x52616a, at(x, 0, 0.05), at(x2, 0, 0.05), 0.119, 0.119, 6);
      }
      for (const s of [-1, 1]) {
        let a = at((s * width) / 2, 0, 0.04);
        for (let j = 1; j <= rows; j++) { const b = at((s * width) / 2, j / rows, 0.04); t.taper(0x53606a, a, b, 0.087, 0.086); a = b; }
        t.taper(0x485661, a, a.clone().add(new V(s * 0.2, 0.21, side * 0.08)), 0.1, 0.012);
      }
    }
    return t.geometry();
  });
}

export function joinery(w: number, h: number, sign: string | undefined, recess: boolean) {
  const t = new Detail();
  const walnut = 0x462c21, ebon = 0x261c19, brass = 0xc49a51, pharmacy = sign === '百草堂';
  for (const y of [3.02, h + 0.25]) {
    t.beam(ebon, 0, y, 0.31, w + 0.26, 0.235, 0.4);
    t.beam(0x83442a, 0, y + 0.036, 0.523, w + 0.25, 0.064, 0.034);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.82);
      for (let j = 0; j < 3; j++) t.beam(j % 2 ? 0x894339 : walnut, x, y - 0.27 + j * 0.078, 0.34, 0.33 + j * 0.24, 0.085, 0.43 + j * 0.137);
    }
  }
  for (const x of [-w * 0.28, 0, w * 0.28]) {
    for (const s of [-1, 0, 1]) t.beam(walnut, x + s * 0.296, h - 0.85, 0.16, 0.035, 1.04, 0.06);
    for (const s of [-1, 1]) t.beam(walnut, x, h - 0.85 + s * 0.27, 0.166, 0.92, 0.046, 0.06);
    t.beam(ebon, x, h - 1.48, 0.144, 1.32, 0.11, 0.23);
  }
  if (recess) {
    for (let j = 0; j < 10; j++) t.beam(j % 3 ? 0x523025 : 0x643a28, (j - 4.5) * 0.195, 1.66, 0.096, 0.178, 2.36, 0.02);
    for (const s of [-1, 1]) {
      t.beam(ebon, s * 0.04, 1.68, 0.125, 0.07, 2.4, 0.035);
      for (const y of [0.58, 1.26, 2.73]) t.beam(walnut, s * 0.51, y, 0.125, 0.95, 0.083, 0.04);
      t.beam(brass, s * 0.24, 1.65, 0.125, 0.087, 0.143, 0.042);
    }
  }
  const bay = Math.max(w * 0.5 - 2.13, 0.57);
  for (const s of [-1, 1]) {
    const x = s * (1.19 + bay / 2);
    for (let j = 0; j < 7; j++) t.beam(walnut, x + ((j - 3) * bay) / 7, 0.73, 0.155, bay / 7 - 0.012, 0.53, 0.21);
    t.beam(ebon, x, 1.86, 0.052, bay, 1.66, 0.1);
    t.beam(0x7c4e2d, x, 1.01, 0.3, bay + 0.12, 0.105, 0.63);
    if (pharmacy) {
      for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) {
        const x1 = x + ((j - 1.5) * bay) / 4, y = 1.21 + k * 0.255, z = 0.165 + ((j * 3 + k * 7) % 11 === 0 ? 0.082 : 0);
        t.beam((j + k) % 3 ? 0x764228 : 0x673821, x1, y, z, bay / 4 - 0.016, 0.236, 0.116);
        t.beam(0xd2b581, x1, y + 0.045, z + 0.063, 0.12, 0.055, 0.013);
        t.beam(brass, x1, y - 0.034, z + 0.079, 0.048, 0.038, 0.043);
      }
      for (let j = -1; j <= 1; j++) {
        const at = (y: number) => new V(x + j * 0.25, y, 0.43);
        t.taper(0xc2b59d, at(1.06), at(1.29), 0.085, 0.111, 10);
        t.taper(0xc2b59d, at(1.29), at(1.34), 0.111, 0.065, 10);
        t.taper(0x632621, at(1.34), at(1.39), 0.078, 0.086, 10);
        t.beam(0x39465c, x + j * 0.25, 1.204, 0.534, 0.094, 0.078, 0.009);
      }
    } else {
      for (let j = -3; j <= 3; j++) t.beam(walnut, x + (j * bay) / 7, 1.86, 0.184, 0.036, 1.63, 0.066);
      for (const y of [1.23, 1.41, 2.37, 2.51, 2.7]) t.beam(walnut, x, y, 0.18, bay, 0.048, 0.067);
    }
  }
  if (sign === '赵记茶面') {
    for (const x of [-1.74, -0.13]) {
      const at = (y: number) => new V(x, y, 1.03);
      t.taper(0xddd4bb, at(0.924), at(1.102), 0.093, 0.184, 14);
      t.taper(0x28425a, at(1.1), at(1.128), 0.185, 0.185, 14);
      for (const dx of [0.04, 0.082]) t.taper(walnut, at(1), new V(x + dx + 0.12, 1.44, 1.04), 0.015, 0.012);
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.92 + 0.126 * i;
      t.taper(0xb88042, new V(-0.3, y, 0.68), new V(-0.3, y + 0.111, 0.68), 0.25, 0.25, 16);
      t.taper(0x5d4127, new V(-0.3, y + 0.11, 0.68), new V(-0.3, y + 0.128, 0.68), 0.256, 0.256, 16);
    }
  }
  return t.mesh(0.68);
}

export function gateCarvings() {
  return sharedDetailMesh('gateCarvings', 0.69, () => {
    const t = new Detail();
    for (const side of [-1, 1]) {
      for (const x of [1.7, 3.8]) {
        const y = x < 2 ? 6.7 : 5.23;
        for (let j = 0; j < 4; j++) {
          t.beam(j % 2 ? 0x622b1e : 0x833b26, side * x, y - 0.62 + j * 0.155, 0, 0.45 + j * 0.286, 0.135, 0.69 + j * 0.18);
          t.beam(0xc1914a, side * x, y - 0.65 + j * 0.155, 0.35 + j * 0.09, 0.34 + j * 0.28, 0.03, 0.035);
        }
        for (const y0 of [0.135, 0.72, 0.91]) t.beam(0x505359, side * x, y0, 0, 0.87, 0.113, 1.02);
        for (const y0 of [1.08, 1.23, 3.75]) t.taper(0xaa773b, new V(side * x, y0, 0), new V(side * x, y0 + 0.073, 0), 0.241, 0.241, 12);
      }
      for (let i = 0; i < 8; i++) t.beam(0x6d3820, side * (1.91 + i * 0.23), 4.77, 0, 0.102, 0.82, 0.27);
      for (const y of [4.43, 4.56, 4.99, 5.17]) t.beam(0x85422c, side * 2.75, y, 0, 2.49, 0.093, 0.41);
      for (let j = 0; j < 4; j++) t.beam(0x572e22, side * 1.7, 4.55 + j * 0.138, 0, 0.48 + j * 0.22, 0.118, 0.54);
    }
    for (const y of [5.13, 5.34, 6.49]) t.beam(0xc18e48, 0, y, 0.24, 4.18, 0.065, 0.045);
    t.beam(0x50261c, 0, 6.528, 0, 4.06, 0.215, 0.446);
    return t.geometry();
  });
}
