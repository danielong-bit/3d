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
  canvas.width = 24;
  canvas.height = 20;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (facing === 'left') {
    ctx.translate(24, 0);
    ctx.scale(-1, 1);
  }

  const coat = '#141318';
  const hi = '#2a2833';
  const eye = alert ? '#f5b83d' : '#7fe089';
  const bell = '#cfa24a';

  if (alert) {
    // Arched bristled back (炸毛预警态)
    px(ctx, 6, 6, 10, 6, coat);
    px(ctx, 8, 5, 6, 2, hi); // bristled spine fur
    // Puffed upright tail
    px(ctx, 3, 3, 3, 8, coat);
    px(ctx, 4, 2, 2, 2, hi);
    // Rigid legs
    px(ctx, 7, 12, 2, 6, coat);
    px(ctx, 14, 12, 2, 6, coat);
    // Alert head & ears
    px(ctx, 15, 7, 6, 6, coat);
    px(ctx, 15, 5, 2, 2, coat);
    px(ctx, 19, 5, 2, 2, coat);
    px(ctx, 17, 9, 2, 2, eye);
    px(ctx, 20, 9, 1, 2, eye);
    // Brass spirit bell
    px(ctx, 15, 13, 2, 2, bell);
  } else {
    // Normal sleek walking / sitting black cat
    const legShift = step % 2 === 0 ? 0 : 1;
    px(ctx, 6, 10, 10, 5, coat);
    px(ctx, 8, 10, 6, 1, hi);
    // Curved tail
    px(ctx, 3, 7, 3, 2, coat);
    px(ctx, 5, 9, 2, 3, coat);
    // Legs
    px(ctx, 7 + legShift, 15, 2, 4, coat);
    px(ctx, 13 - legShift, 15, 2, 4, coat);
    // Head
    px(ctx, 14, 7, 6, 6, coat);
    px(ctx, 15, 5, 2, 2, coat);
    px(ctx, 18, 5, 2, 2, coat);
    // Eyes
    px(ctx, 18, 9, 2, 1, eye);
    // Red collar & bronze bell
    px(ctx, 14, 12, 4, 1, '#8c2822');
    px(ctx, 16, 13, 2, 2, bell);
  }

  return makePixelTexture(canvas);
}

export function createBlackCatSprites(): CatSpriteFrames {
  const left = [drawBlackCatFrame('left', 0, false), drawBlackCatFrame('left', 1, false)];
  const right = [drawBlackCatFrame('right', 0, false), drawBlackCatFrame('right', 1, false)];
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
