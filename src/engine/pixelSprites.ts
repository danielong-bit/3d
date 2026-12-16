import * as THREE from 'three';

export type SpriteDirection = 'front' | 'back' | 'left' | 'right';

export interface CharacterSpriteFrames {
  front: THREE.CanvasTexture[];
  back: THREE.CanvasTexture[];
  left: THREE.CanvasTexture[];
  right: THREE.CanvasTexture[];
  dispose: () => void;
}

export interface CatSpriteFrames {
  left: THREE.CanvasTexture[];
  right: THREE.CanvasTexture[];
  alertLeft: THREE.CanvasTexture;
  alertRight: THREE.CanvasTexture;
  dispose: () => void;
}

export interface NpcSpritePair {
  surface: THREE.CanvasTexture;
  spirit: THREE.CanvasTexture;
  dispose: () => void;
}

function makePixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper to draw crisp integer-pixel rectangles on a tiny pixel canvas.
 */
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draws 林小盏 (Lin Xiaozhan) on a 32x48 pixel canvas with sharp pixel-art silhouette:
 * Republic-era indigo cloth blouse, dark skirt, neat black braid, and glowing brass oil lamp.
 */
function drawLinXiaozhanFrame(dir: SpriteDirection, stepPhase: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const bob = stepPhase === 1 || stepPhase === 3 ? -1 : 0;
  const legSwing = stepPhase === 1 ? 2 : stepPhase === 3 ? -2 : 0;

  // Outline & Palette
  const outline = '#120e10';
  const hair = '#1c1922';
  const hairHi = '#322f3f';
  const skin = '#f0d5bc';
  const skinShade = '#cfa78a';
  const indigo = '#2c4166';
  const indigoDark = '#1c2a44';
  const indigoHi = '#435f8c';
  const skirt = '#1d1e26';
  const skirtHi = '#2c2f3b';
  const lampBrass = '#c99742';
  const lampFlame = '#ffdf86';
  const lampCore = '#fff8dc';

  // Shoes & legs
  const leftLegY = 40 + (legSwing > 0 ? -1 : 0);
  const rightLegY = 40 + (legSwing < 0 ? -1 : 0);

  if (dir === 'front' || dir === 'back') {
    px(ctx, 11, leftLegY, 4, 6, '#231f24');
    px(ctx, 17, rightLegY, 4, 6, '#231f24');
    px(ctx, 11, leftLegY + 4, 4, 2, outline);
    px(ctx, 17, rightLegY + 4, 4, 2, outline);
  } else {
    const dirSign = dir === 'right' ? 1 : -1;
    px(ctx, 13 + legSwing * dirSign, 41, 5, 5, '#231f24');
    px(ctx, 13 - legSwing * dirSign, 41, 4, 5, outline);
  }

  // Long dark pleated skirt
  px(ctx, 9, 28 + bob, 14, 13, outline);
  px(ctx, 10, 29 + bob, 12, 11, skirt);
  px(ctx, 12, 29 + bob, 2, 10, skirtHi);
  px(ctx, 18, 29 + bob, 2, 10, skirtHi);

  // Republic-era indigo blouse (民国斜襟靛蓝布衫)
  px(ctx, 9, 18 + bob, 14, 12, outline);
  px(ctx, 10, 19 + bob, 12, 10, indigo);
  px(ctx, 10, 19 + bob, 4, 9, indigoHi);
  px(ctx, 18, 19 + bob, 4, 9, indigoDark);

  // Collar & frog buttons (斜襟盘扣)
  if (dir === 'front') {
    px(ctx, 14, 19 + bob, 4, 2, '#d8d0c0');
    px(ctx, 17, 21 + bob, 2, 1, '#c8a96e');
    px(ctx, 17, 24 + bob, 2, 1, '#c8a96e');
  } else if (dir === 'right' || dir === 'left') {
    px(ctx, 14, 19 + bob, 4, 2, '#d8d0c0');
  }

  // Head & Face
  px(ctx, 10, 5 + bob, 12, 13, outline);
  px(ctx, 11, 6 + bob, 10, 11, hair);

  if (dir === 'front') {
    px(ctx, 12, 10 + bob, 8, 7, skin);
    px(ctx, 12, 15 + bob, 8, 2, skinShade);
    // Crisp dark eyes
    px(ctx, 13, 12 + bob, 2, 2, '#161114');
    px(ctx, 17, 12 + bob, 2, 2, '#161114');
    // Hair parting & low side braid
    px(ctx, 12, 7 + bob, 7, 2, hairHi);
    px(ctx, 9, 14 + bob, 3, 10, hair);
    px(ctx, 10, 23 + bob, 2, 2, '#9e332c'); // crimson hair tie
  } else if (dir === 'back') {
    px(ctx, 11, 7 + bob, 10, 10, hair);
    px(ctx, 13, 8 + bob, 6, 2, hairHi);
    // Low center braid hanging down back
    px(ctx, 14, 16 + bob, 4, 11, hair);
    px(ctx, 15, 25 + bob, 2, 2, '#9e332c');
  } else if (dir === 'right') {
    px(ctx, 15, 10 + bob, 6, 7, skin);
    px(ctx, 18, 12 + bob, 2, 2, '#161114');
    px(ctx, 11, 7 + bob, 7, 2, hairHi);
    // Braid trailing left
    px(ctx, 9, 15 + bob, 3, 10, hair);
    px(ctx, 10, 24 + bob, 2, 2, '#9e332c');
  } else {
    px(ctx, 11, 10 + bob, 6, 7, skin);
    px(ctx, 12, 12 + bob, 2, 2, '#161114');
    px(ctx, 14, 7 + bob, 7, 2, hairHi);
    // Braid trailing right
    px(ctx, 20, 15 + bob, 3, 10, hair);
    px(ctx, 20, 24 + bob, 2, 2, '#9e332c');
  }

  // Arms + Antique Brass Oil Lamp (老式油灯)
  const lampX = dir === 'left' ? 4 : dir === 'right' ? 23 : dir === 'front' ? 23 : 22;
  const lampY = 23 + bob + (stepPhase === 2 ? 1 : 0);

  // Hand holding lamp
  if (dir === 'left') {
    px(ctx, 7, 22 + bob, 4, 4, indigo);
    px(ctx, 6, 24 + bob, 2, 2, skin);
  } else {
    px(ctx, 21, 22 + bob, 4, 4, indigo);
    px(ctx, 24, 24 + bob, 2, 2, skin);
  }

  // Warm soft lamp aura pixels
  ctx.fillStyle = 'rgba(255, 198, 92, 0.34)';
  ctx.fillRect(lampX - 2, lampY - 2, 9, 11);

  // Brass lamp frame & flame
  px(ctx, lampX, lampY, 5, 7, outline);
  px(ctx, lampX + 1, lampY, 3, 1, lampBrass);
  px(ctx, lampX + 1, lampY + 1, 3, 4, lampFlame);
  px(ctx, lampX + 2, lampY + 2, 1, 2, lampCore);
  px(ctx, lampX + 1, lampY + 5, 3, 2, lampBrass);

  return makePixelTexture(canvas);
}

export function createLinXiaozhanSprites(): CharacterSpriteFrames {
  const dirs: SpriteDirection[] = ['front', 'back', 'left', 'right'];
  const frames = {} as Record<SpriteDirection, THREE.CanvasTexture[]>;
  dirs.forEach((d) => {
    frames[d] = [0, 1, 2, 3].map((phase) => drawLinXiaozhanFrame(d, phase));
  });

  return {
    ...frames,
    dispose: () => {
      dirs.forEach((d) => frames[d].forEach((t) => t.dispose()));
    },
  };
}

function drawBlackCatFrame(
  facing: 'left' | 'right',
  step: number,
  alert: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width=48; canvas.height=40;
  const c=canvas.getContext('2d')!;
  if(facing==='left'){c.translate(48,0);c.scale(-1,1)}
  const ink='#100e18',fur='#24212b',rim='#5b5967',light='#958977';
  function poly(color:string,...points:number[]){
    c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  const gait=[0,3,0,-3][step], up=alert?4:0;
  for(const side of [-1,1])for(const leg of [-1,1]){
    const hip=25+leg*8+side*1.5, foot=hip+gait*leg*side, y=39-(side===1&&step%2===1?2:side<0?1:0);
    poly(ink,hip-3,25,hip+2,24,foot+1,y-3,foot+3,y-2,foot+3,y,foot-2,y,foot-2,y-4,hip-3,32);
    if(side>0)px(c,Math.round(foot),y-2,2,1,rim);
  }
  c.strokeStyle=fur;c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(19,24);
  if(alert)c.bezierCurveTo(2,14,15,3,4,4);
  else c.bezierCurveTo(-2,24,13,9+step,4,12+step);
  c.stroke();
  poly(ink,13,27,14,19-up,19,16-up,28,16-up,33,17,38,19,35,29,30,31,26,29,19,31,14,33);
  poly(fur,14,26,15,20-up,19,17-up,27,17-up,34,20,30,26,24,25,21,24,17,29);
  poly(rim,15,20-up,18,16-up,26,16-up,30,18-up,20,18-up);
  poly(ink,28,6,34,11,39,10,44,5,44,14,46,17,44,21,40,24,34,24,28,20,27,15);
  poly(fur,29,10,33,13,40,11,43,8,43,14,45,17,42,20,38,22,31,19,29,15);
  poly('#9b5355',29,8,33,12,30,13);poly('#9b5355',43,8,43,12,40,12);
  px(c,33,11,6,1,rim);px(c,30,12,3,1,rim);
  for(const x of [33,41]){
    px(c,x,15,alert?3:2,alert?4:3,alert?'#ff9828':'#eed182');
    px(c,x,15,1,1,'#ffffc8');
  }
  px(c,38,19,2,1,light);px(c,43,20,4,1,rim);px(c,27,19,5,1,rim);
  poly('#b32d31',28,20,34,23,39,23,37,25,31,25,28,23);
  px(c,34,25,4,4,'#c17b29');px(c,35,25,2,3,'#fff7aa');px(c,34,28,4,1,'#644025');
  return makePixelTexture(canvas);
}

export function createBlackCatSprites(): CatSpriteFrames {
  const left=[0,1,2,3].map(i=>drawBlackCatFrame('left',i,false));
  const right=[0,1,2,3].map(i=>drawBlackCatFrame('right',i,false));
  const alertLeft = drawBlackCatFrame('left', 0, true);
  const alertRight = drawBlackCatFrame('right', 0, true);

  return {
    left,
    right,
    alertLeft,
    alertRight,
    dispose: () => {
      left.forEach((t) => t.dispose());
      right.forEach((t) => t.dispose());
      alertLeft.dispose();
      alertRight.dispose();
    },
  };
}

/**
 * Generates dual-state townsfolk pixel sprite:
 * Surface world: warm everyday Jiangnan tunic.
 * Spirit Vision: pale corpse-grey face, heavy dark circles under eyes, tattered muted robe.
 */
export function createTownsfolkNpcSprites(variant: 'herbalist' | 'elder'): NpcSpritePair {
  const render = (spirit: boolean): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const outline = '#120e10';
    const skin = spirit ? '#c8ccd0' : '#eac8a8';
    const robe = spirit
      ? '#3d414a'
      : variant === 'herbalist'
        ? '#5b4836'
        : '#3d4a57';
    const trim = spirit ? '#6d2323' : '#9c7d52';
    const hair = variant === 'elder' ? '#b8b6b0' : '#201e24';

    // Boots
    px(ctx, 11, 41, 4, 5, outline);
    px(ctx, 17, 41, 4, 5, outline);

    // Traditional robe (长衫 / 褂子)
    px(ctx, 9, 18, 14, 24, outline);
    px(ctx, 10, 19, 12, 22, robe);
    px(ctx, 15, 19, 2, 22, trim);

    // Head
    px(ctx, 10, 6, 12, 12, outline);
    px(ctx, 11, 7, 10, 10, skin);
    // Cap or hair
    px(ctx, 10, 5, 12, 4, variant === 'herbalist' ? '#231f26' : hair);

    if (spirit) {
      // Sunken dark eye circles (惨白黑眼圈虚耗态)
      px(ctx, 12, 11, 3, 3, '#2d2430');
      px(ctx, 17, 11, 3, 3, '#2d2430');
      px(ctx, 13, 12, 1, 1, '#e8e4dc');
      px(ctx, 18, 12, 1, 1, '#e8e4dc');
      // Subtle crimson aura drip
      px(ctx, 14, 15, 4, 1, '#6b2224');
    } else {
      // Friendly surface eyes & gentle smile
      px(ctx, 13, 12, 2, 1, '#1c1718');
      px(ctx, 17, 12, 2, 1, '#1c1718');
      px(ctx, 14, 15, 4, 1, '#b87b64');
    }

    if (variant === 'elder') {
      px(ctx, 13, 16, 6, 4, hair); // beard
    }

    return makePixelTexture(canvas);
  };

  const surface = render(false);
  const spirit = render(true);
  return {
    surface,
    spirit,
    dispose: () => {
      surface.dispose();
      spirit.dispose();
    },
  };
}

/**
 * Optional hook for loading external pixel-art PNG sprites (with NearestFilter enforced)
 */
export function loadExternalPixelTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

export type CoreNpcArchetype =
  | 'noodle_chef'
  | 'watchman'
  | 'doctor'
  | 'paper_boss'
  | 'school_pair'
  | 'boatman'
  | 'monk';

export interface ThreeStateNpcSprites {
  stage0: THREE.CanvasTexture;
  stage1: THREE.CanvasTexture;
  stage2: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates crisp 32x48 NearestFilter pixel sprites for all 7 core NPCs across 3 states:
 * - stage 0: Republic-era normal townsfolk
 * - stage 1: Pale corpse-grey face, deep dark eye circles, drained aura
 * - stage 2: Distinct Chinese Cthulhu-folklore eldritch mutation
 */
export function createThreeStateNpcSprites(archetype: CoreNpcArchetype): ThreeStateNpcSprites {
  const drawStage = (stage: 0 | 1 | 2): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const outline = '#110d0f';

    // Stage 2: Distinct Forbidden Eldritch Forms
    if (stage === 2) {
      if (archetype === 'noodle_chef') {
        // 肉身鼎釜融合体 (Iron cauldron fused torso with boiling crimson-ash steam)
        px(ctx, 10, 41, 4, 5, outline);
        px(ctx, 18, 41, 4, 5, outline);
        // Huge black iron cauldron torso
        px(ctx, 5, 19, 22, 22, outline);
        px(ctx, 6, 20, 20, 20, '#27262d');
        px(ctx, 8, 22, 16, 15, '#3b3944');
        // Boiling crimson/ash broth rim
        px(ctx, 7, 18, 18, 3, '#a8342d');
        px(ctx, 10, 14, 3, 4, '#d9cfc5');
        px(ctx, 18, 12, 3, 6, '#b8a9a0');
        // Sunken head emerging from cauldron rim
        px(ctx, 11, 6, 10, 11, outline);
        px(ctx, 12, 7, 8, 9, '#b8bdc4');
        px(ctx, 13, 10, 2, 3, '#1c1218');
        px(ctx, 17, 10, 2, 3, '#1c1218');
        px(ctx, 14, 14, 4, 2, '#822020');
      } else if (archetype === 'watchman') {
        // 鸣锣铜钟裂口怪 (Cracked bronze giant bell head + skeletal arms striking gong)
        px(ctx, 11, 39, 3, 7, '#5a5552');
        px(ctx, 18, 39, 3, 7, '#5a5552');
        // Gaunt dark body + hanging bronze gong
        px(ctx, 10, 21, 12, 19, outline);
        px(ctx, 11, 22, 10, 17, '#2c2930');
        px(ctx, 12, 26, 8, 8, '#a67f3b');
        px(ctx, 14, 28, 4, 4, '#d9b364');
        // Skeletal striking arms
        px(ctx, 4, 23, 6, 2, '#d4cdc0');
        px(ctx, 22, 23, 6, 2, '#d4cdc0');
        // Huge cracked bronze bell head
        px(ctx, 7, 4, 18, 17, outline);
        px(ctx, 8, 5, 16, 15, '#596b57');
        px(ctx, 10, 6, 12, 12, '#7c9170');
        // Jagged red fissure mouth across bell
        px(ctx, 9, 13, 14, 3, '#7a191c');
        px(ctx, 11, 14, 2, 2, '#f0e6d8');
        px(ctx, 15, 14, 2, 2, '#f0e6d8');
        px(ctx, 19, 14, 2, 2, '#f0e6d8');
      } else if (archetype === 'doctor') {
        // 百草药屉缝合畸变态 (Stitched apothecary cabinet drawers torso)
        px(ctx, 11, 40, 4, 6, outline);
        px(ctx, 17, 40, 4, 6, outline);
        px(ctx, 6, 17, 20, 24, outline);
        px(ctx, 7, 18, 18, 22, '#3d281f');
        // 3x3 apothecary drawer grid with brass rings & dripping herbs/hair
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const dx = 8 + c * 6;
            const dy = 19 + r * 7;
            px(ctx, dx, dy, 5, 6, '#593b2d');
            px(ctx, dx + 2, dy + 2, 1, 2, '#d6b06a');
          }
        }
        px(ctx, 14, 24, 2, 12, '#141016'); // leaking dark hair
        px(ctx, 21, 29, 4, 8, '#7a2525'); // cinnabar seep
        px(ctx, 11, 5, 10, 12, outline);
        px(ctx, 12, 6, 8, 10, '#c0c4c7');
        px(ctx, 13, 9, 2, 3, '#22151e');
        px(ctx, 17, 9, 2, 3, '#22151e');
      } else if (archetype === 'paper_boss') {
        // 纸肉倒错体 (Bamboo splints propping pale skin + blood-paper shrine emerging from neck)
        px(ctx, 11, 40, 3, 6, '#c7b388'); // bamboo stilts
        px(ctx, 18, 40, 3, 6, '#c7b388');
        px(ctx, 8, 19, 16, 21, outline);
        px(ctx, 9, 20, 14, 19, '#e0d9cf'); // paper-thin pale robe
        // Exposed bamboo ribs
        px(ctx, 10, 23, 12, 1, '#b89452');
        px(ctx, 10, 28, 12, 1, '#b89452');
        px(ctx, 10, 33, 12, 1, '#b89452');
        // Red paper shrine atop split neck
        px(ctx, 8, 3, 16, 15, outline);
        px(ctx, 9, 4, 14, 13, '#962222');
        px(ctx, 11, 6, 10, 10, '#240b0d');
        px(ctx, 14, 8, 4, 7, '#f0d8a8'); // tiny golden paper idol
        px(ctx, 7, 17, 18, 2, '#d9483b');
      } else if (archetype === 'school_pair') {
        // 血肉连理畸变体 (Teacher + Student fused with wooden desk & chalkboard)
        px(ctx, 4, 18, 24, 24, outline);
        px(ctx, 5, 19, 22, 14, '#24382c'); // cracked chalkboard torso
        px(ctx, 7, 21, 18, 10, '#1a2b22');
        px(ctx, 10, 23, 12, 2, '#b53a34'); // crimson chalk scrawl
        px(ctx, 6, 33, 20, 9, '#5c3c24'); // fused wooden desk
        // Twin pale heads tilted toward each other
        px(ctx, 7, 7, 9, 11, outline);
        px(ctx, 8, 8, 7, 9, '#c6cbd0');
        px(ctx, 9, 11, 2, 2, '#1a121a');
        px(ctx, 12, 11, 2, 2, '#1a121a');
        px(ctx, 16, 10, 8, 9, outline);
        px(ctx, 17, 11, 6, 7, '#c6cbd0');
        px(ctx, 18, 13, 1, 2, '#1a121a');
        px(ctx, 21, 13, 1, 2, '#1a121a');
      } else if (archetype === 'boatman') {
        // 水雾藤壶触手化摆渡体 (Barnacle-encrusted raincoat & dark mist tentacles)
        // Writhing mist tentacles base
        px(ctx, 5, 36, 4, 10, '#18242a');
        px(ctx, 11, 38, 4, 9, '#23353d');
        px(ctx, 17, 37, 4, 10, '#18242a');
        px(ctx, 23, 35, 4, 10, '#23353d');
        // Raincoat + pale barnacle clusters
        px(ctx, 7, 17, 18, 21, outline);
        px(ctx, 8, 18, 16, 19, '#2b3b3d');
        px(ctx, 10, 21, 3, 3, '#c8d1cc');
        px(ctx, 17, 24, 4, 3, '#c8d1cc');
        px(ctx, 12, 29, 3, 3, '#98a6a0');
        // Fused bamboo pole through arm
        px(ctx, 26, 4, 2, 42, '#7d6945');
        // Conical bamboo hat + dark eye void
        px(ctx, 6, 8, 20, 5, '#594b34');
        px(ctx, 10, 5, 12, 4, '#705e42');
        px(ctx, 11, 13, 10, 5, '#131b1f');
        px(ctx, 13, 14, 2, 2, '#9ee0d2');
        px(ctx, 17, 14, 2, 2, '#9ee0d2');
      } else {
        // 肉身骨塔佛龛 · 智净法师 (White bone pagoda head + golden halo of praying hands)
        px(ctx, 11, 41, 4, 5, outline);
        px(ctx, 17, 41, 4, 5, outline);
        // Many fine praying palms halo behind robe
        for (let a = 0; a < 6; a++) {
          px(ctx, 3, 15 + a * 3, 5, 2, '#e2d7c5');
          px(ctx, 24, 15 + a * 3, 5, 2, '#e2d7c5');
        }
        // Ochre monk kasaya robe
        px(ctx, 9, 19, 14, 22, outline);
        px(ctx, 10, 20, 12, 20, '#785124');
        px(ctx, 10, 20, 6, 18, '#a67432');
        px(ctx, 14, 24, 4, 5, '#e8d7b5'); // praying palms in front
        // White bone pagoda head (3 tiers)
        px(ctx, 9, 13, 14, 6, '#e8e2d5');
        px(ctx, 11, 8, 10, 5, '#f2ece0');
        px(ctx, 13, 4, 6, 4, '#ffffff');
        px(ctx, 15, 2, 2, 2, '#e6b85c'); // golden finial
        // Calm warm glowing eyes on lowest tier
        px(ctx, 13, 15, 2, 2, '#f0c05a');
        px(ctx, 17, 15, 2, 2, '#f0c05a');
      }
      return makePixelTexture(canvas);
    }

    // Stage 0 (Surface Normal) & Stage 1 (Pale Yang-Drained)
    const drained = stage === 1;
    const skin = drained ? '#c4c8cc' : '#ecc9a9';

    let robe = '#4d463c';
    let accent = '#a68652';
    let hatColor: string | null = null;

    if (archetype === 'noodle_chef') {
      robe = drained ? '#3a3e47' : '#2d4663';
      accent = drained ? '#7d2a2a' : '#d9cfc0'; // apron
    } else if (archetype === 'watchman') {
      robe = drained ? '#32343b' : '#29303b';
      accent = drained ? '#8c312b' : '#c99b44'; // bronze gong
      hatColor = '#1c1b22';
    } else if (archetype === 'doctor') {
      robe = drained ? '#404248' : '#5e4b38';
      accent = drained ? '#6e2828' : '#b89b6d';
      hatColor = '#211d24';
    } else if (archetype === 'paper_boss') {
      robe = drained ? '#333640' : '#22314f';
      accent = drained ? '#9e2b2b' : '#cfc6b8';
    } else if (archetype === 'school_pair') {
      robe = drained ? '#3b3e47' : '#3d4c5c';
      accent = drained ? '#7c2b2b' : '#cfc5b4';
    } else if (archetype === 'boatman') {
      robe = drained ? '#353d3e' : '#5e5038'; // straw raincoat
      accent = '#7d6b47';
      hatColor = '#7d6640';
    } else if (archetype === 'monk') {
      robe = drained ? '#5e4b30' : '#8f5e24'; // ochre kasaya
      accent = '#c79546';
    }

    for(const side of [-1,1]){
      const col=side<0?11:17;
      px(ctx,col,38,4,7,outline);
      px(ctx,col+1,39,2,5,'#312b2e');
      px(ctx,col+(side<0?-1:0),44,5,2,outline);
      px(ctx,col+(side<0?-1:1),44,4,1,'#665349');
    }
    for(let y=16;y<=41;y++){
      const w=y<20?4+y-16:Math.floor(5+(y-20)/7);
      px(ctx,16-w,y,2*w,1,outline);
      if(y===41)break;
      px(ctx,17-w,y,2*w-2,1,robe);
      px(ctx,17-w,y,2,1,'#fff2b21f');
      px(ctx,13+w,y,2,1,'#0905126b');
      if(y>24)px(ctx,18,y,1,1,'#11091566');
      if(y>26&&y<40&&archetype==='noodle_chef')px(ctx,13,y,7,1,accent);
      if(y>=19&&y<=30){
        const a= Math.min(9,6+Math.floor((y-18)/3));
        for(const x of [15-a,13+a]){
          px(ctx,x,y,4,1,outline);
          px(ctx,x+1,y,2,1,y>28?skin:robe);
          if(y===28)px(ctx,x,y,4,1,accent);
        }
      }
    }
    for(let i=0;i<5;i++){px(ctx,12+i,17+i,2,1,accent);px(ctx,19-i,17+i,1,1,accent)}
    px(ctx,11,25,10,2,'#25191b');px(ctx,15,25,3,2,'#9d7546');
    for(const y of [22,24,29,34])px(ctx,16,y,1,1,accent);

    // Special props per archetype
    if (archetype === 'watchman') {
      px(ctx, 22, 25, 6, 6, drained ? '#6e322c' : '#d6aa50'); // gong
    } else if (archetype === 'boatman') {
      px(ctx, 25, 8, 2, 38, '#7a6544'); // bamboo pole
    } else if (archetype === 'monk') {
      // Prayer beads
      px(ctx, 13, 26, 6, 2, '#3d2515');
    } else if (archetype === 'school_pair') {
      // Draw smaller student silhouette beside teacher
      px(ctx, 21, 24, 9, 18, outline);
      px(ctx, 22, 25, 7, 16, drained ? '#383d46' : '#324869');
      px(ctx, 22, 16, 7, 8, outline);
      px(ctx, 23, 17, 5, 6, skin);
      px(ctx, 24, 19, 1, 2, '#1c151b');
      px(ctx, 26, 19, 1, 2, '#1c151b');
    }

    // Head
    for(let y=5;y<=17;y++){
      const w=[3,5,6,6,6,6,6,6,6,5,5,4,3][y-5];
      px(ctx,16-w,y,w*2,1,outline);
      px(ctx,17-w,y,w*2-2,1,skin);
      px(ctx,14+w,y,1,1,'#703f3659');
    }
    if(archetype!=='monk'){
      const hair=archetype==='doctor'?'#665451':outline;
      px(ctx,11,7,10,2,hair);px(ctx,10,8,2,5,hair);px(ctx,20,8,2,5,hair);
      px(ctx,13,5,6,2,hair);px(ctx,12,6,8,1,hair);px(ctx,12,9,2,1,hair);
      px(ctx,12,7,4,1,'#92817488');px(ctx,12,10,3,1,'#4d3935');px(ctx,17,10,3,1,'#4d3935');
      if(archetype==='doctor'||archetype==='watchman'){
        px(ctx,13,15,6,2,hair);px(ctx,14,17,4,2,hair);px(ctx,15,19,2,2,hair);px(ctx,15,16,1,3,'#bdad96');
      }
    }


    if (archetype === 'boatman') {
      px(ctx, 6, 5, 20, 4, hatColor ?? '#7d6640');
      px(ctx, 10, 3, 12, 3, '#967c50');
    } else if (archetype !== 'monk') {
      px(ctx, 10, 5, 12, 4, hatColor ?? (archetype === 'paper_boss' ? '#b5b2ab' : '#201e24'));
    }

    if (drained) {
      // Heavy dark eye circles & hollow pale stare
      px(ctx, 12, 11, 3, 3, '#2b202e');
      px(ctx, 17, 11, 3, 3, '#2b202e');
      px(ctx, 13, 12, 1, 1, '#e8e4dc');
      px(ctx, 18, 12, 1, 1, '#e8e4dc');
      px(ctx, 14, 15, 4, 1, '#6e2326');
    } else {
      px(ctx, 13, 12, 2, 1, '#1a1518');
      px(ctx, 17, 12, 2, 1, '#1a1518');
      px(ctx, 14, 15, 4, 1, '#b57b65');
    }

    return makePixelTexture(canvas);
  };

  const stage0 = drawStage(0);
  const stage1 = drawStage(1);
  const stage2 = drawStage(2);

  return {
    stage0,
    stage1,
    stage2,
    dispose: () => {
      stage0.dispose();
      stage1.dispose();
      stage2.dispose();
    },
  };
}

