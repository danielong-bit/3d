import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function draw_createBrickWallTextures(
  maxAnisotropy: number,
  tint: 'grey' | 'plaster' | 'templeRed' = 'grey'
): MaterialTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = createCanvas(size, size);
  const [bCanvas, bCtx] = createCanvas(size, size);
  const rand = seededRand(tint === 'grey' ? 101 : tint === 'plaster' ? 202 : 303);

  if (tint === 'plaster') {
    // Jiangnan white-washed lime plaster with damp moss stains at base
    cCtx.fillStyle = '#cfc9bc';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 34;
      const shade = Math.floor(175 + rand() * 36);
      cCtx.fillStyle = `rgba(${shade}, ${shade - 4}, ${shade - 12}, 0.14)`;
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const bVal = Math.floor(110 + rand() * 35);
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.18)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Damp seepage & moss along lower section
    const grad = cCtx.createLinearGradient(0, size * 0.65, 0, size);
    grad.addColorStop(0, 'rgba(54, 62, 50, 0)');
    grad.addColorStop(1, 'rgba(46, 52, 42, 0.58)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, size * 0.65, size, size * 0.35);

    // Hairline plaster cracks
    cCtx.strokeStyle = 'rgba(72, 68, 60, 0.35)';
    bCtx.strokeStyle = 'rgba(30, 30, 30, 0.7)';
    cCtx.lineWidth = 1.5;
    bCtx.lineWidth = 2;
    for (let c = 0; c < 6; c++) {
      let cx = rand() * size;
      let cy = rand() * size;
      cCtx.beginPath();
      bCtx.beginPath();
      cCtx.moveTo(cx, cy);
      bCtx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 44;
        cy += rand() * 38;
        cCtx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }
      cCtx.stroke();
      bCtx.stroke();
    }
  } else {
    // Grey Jiangnan brick or vermilion temple enclosure brick
    const mortarColor = tint === 'templeRed' ? '#4a211d' : '#2e3136';
    cCtx.fillStyle = mortarColor;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, 0, size, size);

    const rows = 16;
    const cols = 8;
    const bh = size / rows;
    const bw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : bw * 0.5;
      for (let col = -1; col <= cols; col++) {
        const bx = col * bw + offset;
        const by = r * bh;
        const v = rand();

        if (tint === 'templeRed') {
          const red = Math.floor(116 + v * 28);
          const grn = Math.floor(38 + v * 14);
          const blu = Math.floor(30 + v * 12);
          cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
        } else {
          const base = Math.floor(72 + v * 34);
          cCtx.fillStyle = `rgb(${base - 2},${base},${base + 6})`;
        }

        cCtx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

        // Subtle weathering speckles
        cCtx.fillStyle =
          rand() > 0.5 ? 'rgba(20, 24, 28, 0.18)' : 'rgba(210, 214, 200, 0.08)';
        cCtx.fillRect(bx + 2, by + 2, bw - 4, (bh - 4) * (0.25 + rand() * 0.4));

        // Bump height per brick
        const bump = Math.floor(155 + v * 75);
        bCtx.fillStyle = `rgb(${bump},${bump},${bump})`;
        bCtx.fillRect(bx + 2.5, by + 2.5, bw - 5, bh - 5);
      }
    }

    // Damp moss patches on grey brick
    if (tint === 'grey') {
      for (let m = 0; m < 18; m++) {
        const mx = rand() * size;
        const my = size * 0.55 + rand() * size * 0.45;
        const mr = 14 + rand() * 30;
        const g = cCtx.createRadialGradient(mx, my, 2, mx, my, mr);
        g.addColorStop(0, 'rgba(46, 62, 42, 0.42)');
        g.addColorStop(1, 'rgba(46, 62, 42, 0)');
        cCtx.fillStyle = g;
        cCtx.beginPath();
        cCtx.arc(mx, my, mr, 0, Math.PI * 2);
        cCtx.fill();
      }
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function draw_createFlagstoneTextures(maxAnisotropy: number): MaterialTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = createCanvas(size, size);
  const [bCanvas, bCtx] = createCanvas(size, size);
  const [rCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRand(404);

  cCtx.fillStyle = '#22262b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d0d0d0';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rh = size / rows;
  for (let row = 0; row < rows; row++) {
    let x = 0;
    while (x < size) {
      const w = Math.min(size - x, 72 + Math.floor(rand() * 76));
      const v = rand();
      const base = Math.floor(66 + v * 32);
      cCtx.fillStyle = `rgb(${base - 3}, ${base + 1}, ${base + 8})`;
      cCtx.fillRect(x + 3, row * rh + 3, w - 6, rh - 6);

      // Subtle bevel highlight
      cCtx.strokeStyle = 'rgba(180, 192, 200, 0.14)';
      cCtx.lineWidth = 1.5;
      cCtx.strokeRect(x + 4, row * rh + 4, w - 8, rh - 8);

      // Bump height
      const bv = Math.floor(175 + v * 60);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 3, row * rh + 3, w - 6, rh - 6);

      // Roughness variation (puddles smoother, stone rougher)
      const rv = Math.floor(110 + v * 90);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 3, row * rh + 3, w - 6, rh - 6);

      x += w;
    }
  }

  // Worn slate edges, mineral streaks, pitted highlights and water collecting in joints.
  for(let i=0;i<9800;i++){
    const x=rand()*size,y=rand()*size;
    const bright=rand()>.5;
    cCtx.fillStyle=bright?'#a7bac038':'#07152152';
    cCtx.fillRect(x,y,1+rand()**4*19,.6+rand()*1.8);
    bCtx.fillStyle=bright?'#ffffff12':'#00000021';bCtx.fillRect(x,y,2+rand()*5,1.4);
  }
  for(let i=0;i<29;i++){
    let x=rand()*size,y=Math.floor(rand()*8)*64;
    cCtx.beginPath();cCtx.moveTo(x,y);
    for(let j=0;j<6;j++){x+=rand()*16-6;y+=rand()*6;cCtx.lineTo(x,y)}
    cCtx.strokeStyle='#1519179c';cCtx.lineWidth=1.4;cCtx.stroke();
  }
  const grain=cCtx.getImageData(0,0,size,size);
  const b=bCtx.getImageData(0,0,size,size);
  const r=rCtx.getImageData(0,0,size,size);
  for(let i=0;i<size*size;i++){
    const x=i%size,y=i>>9;
    const v=rand()-.5, veins=Math.sin(x*.11+y*.12+4*Math.sin(y*.073))*Math.sin(x*.052-y*.17);
    for(let j=i*4;j<i*4+3;j++){
      grain.data[j]+=v*31+veins*9-12;
      b.data[j]+=v*21+veins*7;
      r.data[j]+=v*58+veins*54;
    }
  }
  cCtx.putImageData(grain,0,0);bCtx.putImageData(b,0,0);rCtx.putImageData(r,0,0);
  // Moss & dirt in cracks
  for (let i = 0; i < 40; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 8 + rand() * 18;
    cCtx.fillStyle = 'rgba(42, 54, 42, 0.25)';
    cCtx.beginPath();
    cCtx.arc(px, py, pr, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function draw_createRoofTileTexture(maxAnisotropy: number): MaterialTextureSet {
  const size = 256;
  const [cCanvas, cCtx] = createCanvas(size, size);
  const [bCanvas, bCtx] = createCanvas(size, size);

  cCtx.fillStyle = '#1d2228';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const cols = 12;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  for (let c = 0; c < cols; c++) {
    const x = c * cw;
    const grad = cCtx.createLinearGradient(x, 0, x + cw, 0);
    grad.addColorStop(0, '#181c22');
    grad.addColorStop(0.45, '#343c46');
    grad.addColorStop(1, '#15191f');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x, 0, cw, size);

    const bGrad = bCtx.createLinearGradient(x, 0, x + cw, 0);
    bGrad.addColorStop(0, '#222222');
    bGrad.addColorStop(0.5, '#efefef');
    bGrad.addColorStop(1, '#222222');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x, 0, cw, size);
  }

  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    cCtx.fillStyle = 'rgba(8, 10, 14, 0.55)';
    cCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#151515';
    bCtx.fillRect(0, y, size, 3);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWoodTexture(
  maxAnisotropy: number,
  tone: 'dark' | 'lacquerRed' = 'dark'
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);
  const rand = seededRand(tone === 'dark' ? 505 : 606);

  ctx.fillStyle = tone === 'dark' ? '#332219' : '#5e1e18';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const y = rand() * size;
    const h = 1 + rand() * 3;
    ctx.fillStyle =
      tone === 'dark'
        ? rand() > 0.5
          ? 'rgba(20, 12, 8, 0.35)'
          : 'rgba(86, 58, 38, 0.2)'
        : rand() > 0.5
          ? 'rgba(42, 12, 10, 0.35)'
          : 'rgba(132, 48, 34, 0.22)';
    ctx.fillRect(0, y, size, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLatticeWindowTexture(
  maxAnisotropy: number,
  warmLit = true
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);

  // Paper pane glow
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 140);
  if (warmLit) {
    grad.addColorStop(0, '#f3c677');
    grad.addColorStop(0.65, '#b87635');
    grad.addColorStop(1, '#4c2c16');
  } else {
    grad.addColorStop(0, '#7c888c');
    grad.addColorStop(0.7, '#3f494d');
    grad.addColorStop(1, '#1d2326');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Carved Chinese wooden lattice grid
  ctx.strokeStyle = '#241710';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  ctx.lineWidth = 5;
  const step = size / 4;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }

  // Inner ornamental diamond
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size / 2, step * 0.65);
  ctx.lineTo(size - step * 0.65, size / 2);
  ctx.lineTo(size / 2, size - step * 0.65);
  ctx.lineTo(step * 0.65, size / 2);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignboardTexture(
  title: string,
  subtitle: string,
  style: 'goldBlack' | 'whiteFuneral' | 'crimsonTemple' | 'chalkboard',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 192);

  if (style === 'goldBlack') {
    ctx.fillStyle = '#19130f';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#b9904c';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 152);

    ctx.fillStyle = '#e5bc73';
    ctx.font = 'bold 74px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 86);

    ctx.fillStyle = '#a88a58';
    ctx.font = '24px "Noto Serif SC", serif';
    ctx.fillText(subtitle, 256, 146);
  } else if (style === 'whiteFuneral') {
    ctx.fillStyle = '#d7d3c8';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#252629';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = '#1b1d20';
    ctx.font = 'bold 72px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 86);

    ctx.fillStyle = '#474a4f';
    ctx.font = '22px "Noto Serif SC", serif';
    ctx.fillText(subtitle, 256, 146);
  } else if (style === 'crimsonTemple') {
    ctx.fillStyle = '#5c1712';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#d7a84f';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = '#f2cc74';
    ctx.font = 'bold 76px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 88);

    ctx.fillStyle = '#d9b574';
    ctx.font = '24px "Noto Serif SC", serif';
    ctx.fillText(subtitle, 256, 148);
  } else {
    // Old wooden chalk slate
    ctx.fillStyle = '#222624';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#5a402a';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 180);

    ctx.fillStyle = '#e2dfd5';
    ctx.font = 'bold 46px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 74);

    ctx.fillStyle = '#d49d8c';
    ctx.font = '26px "Noto Serif SC", serif';
    ctx.fillText(subtitle, 256, 134);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTalismanDecalTexture(glyphs = '镇煞封印'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 256);
  ctx.fillStyle = '#c94c2c';
  ctx.fillRect(8, 8, 112, 240);
  ctx.strokeStyle = '#6b180e';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 100, 228);

  // Folk crimson rune strokes
  ctx.fillStyle = '#240907';
  ctx.font = 'bold 42px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = glyphs.split('');
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 64, 52 + idx * 50);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedMaterials=new Map<string,MaterialTextureSet>();
function shared<T extends unknown[]>(draw:(...args:T)=>MaterialTextureSet){
  return (...args:T)=>{
    const key=draw.name+JSON.stringify(args);
    let set=sharedMaterials.get(key);
    if(!set){
      set=draw(...args);
      sharedMaterials.set(key,set);
      for(const tex of Object.values(set))tex.userData.shared=true;
    }
    for(const tex of Object.values(set))tex.repeat.set(1,1);
    return set;
  };
}
export const createBrickWallTextures=shared(draw_createBrickWallTextures);
export const createRoofTileTexture=shared(draw_createRoofTileTexture);
export const createFlagstoneTextures=shared(draw_createFlagstoneTextures);
export function releaseMaterials(){
  for(const set of sharedMaterials.values())for(const tex of Object.values(set))tex.dispose();
  sharedMaterials.clear();
}
