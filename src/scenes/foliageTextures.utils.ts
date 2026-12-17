import * as THREE from 'three';

export type FoliageKind = 'pine' | 'willow' | 'bamboo';

const foliageCache: Partial<Record<FoliageKind, THREE.CanvasTexture>> = {};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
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

/**
 * Hand-painted transparent ink-wash Jiangnan foliage textures (zero ConeGeometry!).
 * Used with 3-plane crossed geometry for 360°-readable pines, weeping willows, and bamboo.
 */
export function getFoliageTexture(kind: FoliageKind): THREE.CanvasTexture {
  const hit = foliageCache[kind];
  if (hit) return hit;

  const [c, ctx] = makeCanvas(256, 384);
  ctx.clearRect(0, 0, 256, 384);

  if (kind === 'pine') {
    // Gnarled ink-brown pine trunk + limbs
    ctx.strokeStyle = '#36271d';
    ctx.lineCap = 'round';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(128, 380); ctx.quadraticCurveTo(118, 280, 126, 165); ctx.quadraticCurveTo(132, 110, 128, 62); ctx.stroke();
    ctx.lineWidth = 9;
    const limbs: [number, number, number, number][] = [
      [124, 248, 52, 218], [126, 224, 202, 198], [125, 178, 44, 152],
      [128, 158, 212, 134], [126, 116, 66, 94], [128, 102, 192, 82],
    ];
    for (const [x1, y1, x2, y2] of limbs) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) * 0.5, y1 - 8, x2, y2); ctx.stroke();
    }
    // Layered ink-jade pine needle pads
    const pads: [number, number, number, number, string][] = [
      [62, 218, 46, 20, '#1f362c'], [196, 198, 48, 20, '#223b2f'],
      [126, 192, 54, 22, '#274336'], [54, 150, 46, 19, '#243d32'],
      [204, 134, 46, 19, '#294537'], [128, 144, 58, 24, '#2d4d3c'],
      [74, 92, 42, 18, '#2b4a3a'], [184, 82, 42, 18, '#305240'],
      [128, 64, 54, 24, '#365a46'], [128, 38, 34, 16, '#3e6650'],
    ];
    for (const [cx, cy, rx, ry, col] of pads) {
      ctx.fillStyle = col;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const px = cx + Math.cos(a) * rx * (0.45 + (i % 3) * 0.22);
        const py = cy + Math.sin(a) * ry * (0.45 + ((i + 1) % 3) * 0.2);
        ctx.beginPath();
        ctx.ellipse(px, py, 14 + (i % 4) * 3, 7 + (i % 3) * 2, (i % 5 - 2) * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(134,174,132,0.22)';
      ctx.beginPath(); ctx.ellipse(cx, cy - ry * 0.35, rx * 0.65, ry * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'willow') {
    // Leaning dark willow trunk
    ctx.strokeStyle = '#3d2e22';
    ctx.lineCap = 'round';
    ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(126, 382); ctx.quadraticCurveTo(116, 280, 128, 145); ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(124, 175); ctx.quadraticCurveTo(80, 120, 48, 108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(128, 162); ctx.quadraticCurveTo(175, 112, 208, 104); ctx.stroke();
    // Soft canopy core
    ctx.fillStyle = '#314f38';
    ctx.beginPath(); ctx.ellipse(128, 106, 94, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#436846';
    ctx.beginPath(); ctx.ellipse(128, 92, 74, 42, 0, 0, Math.PI * 2); ctx.fill();
    // Cascading weeping willow fronds
    for (let i = 0; i < 34; i++) {
      const sx = 28 + (i / 33) * 200;
      const sy = 84 + Math.abs(sx - 128) * 0.25 + (i % 3) * 8;
      const len = 135 + ((i * 37) % 105);
      ctx.strokeStyle = i % 3 === 0 ? '#5c7e52' : i % 2 === 0 ? '#3f6242' : '#2f4e35';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + Math.sin(i) * 14, sy + len * 0.55, sx + Math.cos(i) * 10, Math.min(358, sy + len));
      ctx.stroke();
      for (let d = 16; d < len; d += 18) {
        const lx = sx + Math.sin(i + d * 0.03) * 6;
        const ly = Math.min(356, sy + d);
        ctx.fillStyle = d % 36 === 16 ? '#678c59' : '#436846';
        ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 2.2, 0.55, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Slender Jiangnan bamboo clump (5 segmented stalks + sharp leaf tufts)
    const stalks = [68, 98, 128, 156, 186];
    for (let s = 0; s < stalks.length; s++) {
      const bx = stalks[s];
      const lean = (s - 2) * 9;
      ctx.strokeStyle = s % 2 === 0 ? '#4d6b43' : '#3a5735';
      ctx.lineWidth = 5.5 - Math.abs(s - 2) * 0.6;
      ctx.beginPath(); ctx.moveTo(bx, 382); ctx.quadraticCurveTo(bx + lean * 0.4, 210, bx + lean, 34 + (s % 2) * 22); ctx.stroke();
      // Nodes
      ctx.strokeStyle = '#273c24';
      ctx.lineWidth = 2;
      for (let ny = 340; ny > 60; ny -= 38) {
        const nx = bx + lean * (1 - ny / 382);
        ctx.beginPath(); ctx.moveTo(nx - 4, ny); ctx.lineTo(nx + 4, ny); ctx.stroke();
      }
      // Sharp angled bamboo leaves
      for (let ly = 260; ly > 36; ly -= 34) {
        const lx = bx + lean * (1 - ly / 382);
        for (let l = 0; l < 5; l++) {
          const ang = -0.9 + l * 0.45 + (s % 2 ? 0.2 : -0.2);
          ctx.fillStyle = l % 2 === 0 ? '#4f7344' : '#345232';
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
          ctx.beginPath(); ctx.ellipse(16, 0, 18, 3.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  const tex = finalizeTex(c, true);
  foliageCache[kind] = tex;
  return tex;
}

/**
 * Builds a single merged 3-plane crossed card (0°, 60°, 120° around Y, feet at y=0)
 * so instanced hand-painted foliage reads volumetrically from any 360° camera angle.
 */
export function createCrossPlaneFoliageGeometry(width: number, height: number): THREE.BufferGeometry {
  const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hw = width * 0.5;

  for (let i = 0; i < angles.length; i++) {
    const c = Math.cos(angles[i]);
    const s = Math.sin(angles[i]);
    const base = i * 4;
    positions.push(
      -hw * c, 0, -hw * s,
       hw * c, 0,  hw * s,
       hw * c, height,  hw * s,
      -hw * c, height, -hw * s,
    );
    for (let k = 0; k < 4; k++) normals.push(-s, 0.35, c);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export {
  getGroundAoTexture, getMossLeafTexture, getMossyEarthTexture,
  getPuddleTexture, getShopBannerTexture, getWarmDoorGlowTexture,
} from './groundDecals.utils';
